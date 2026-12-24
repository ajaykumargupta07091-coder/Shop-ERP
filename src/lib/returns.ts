import { prisma } from "./prisma";
import { ValidationError } from "./errors";
import { logAudit } from "./audit";
import { Prisma } from "@prisma/client";

const Decimal = Prisma.Decimal;

export type ReturnItemConditionValue = "RESELLABLE" | "DAMAGED";

export type SaleReturnItemInput = {
  productId: number;
  quantity: number;
  condition?: ReturnItemConditionValue;
};

export type CreateSaleReturnInput = {
  saleId: number;
  items: SaleReturnItemInput[];
  reason?: string | null;
  refundMethod?: string | null;
  refundAmount?: number;
  creditAmount?: number;
  userId?: number | null;
};

function toDecimal(value: number | string | Prisma.Decimal): Prisma.Decimal {
  return new Decimal(value as never);
}

const VALID_CONDITIONS: ReturnItemConditionValue[] = ["RESELLABLE", "DAMAGED"];
const VALID_METHODS = ["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"];

export async function createSaleReturn(input: CreateSaleReturnInput) {
  const { saleId, items, reason, refundMethod, userId } = input;

  if (!Number.isInteger(saleId) || saleId <= 0) {
    throw new ValidationError("A valid sale is required.");
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationError("At least one return item is required.");
  }

  const refundAmount = typeof input.refundAmount === "number" ? input.refundAmount : 0;
  let creditAmount = typeof input.creditAmount === "number" ? input.creditAmount : undefined;

  for (const item of items) {
    if (!Number.isInteger(item.productId) || item.productId <= 0) {
      throw new ValidationError("Invalid product.");
    }
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new ValidationError("Return quantity must be a positive integer.");
    }
    if (item.condition && !VALID_CONDITIONS.includes(item.condition)) {
      throw new ValidationError("Invalid return condition.");
    }
  }

  if (Number.isNaN(refundAmount) || refundAmount < 0) {
    throw new ValidationError("Refund amount cannot be negative.");
  }
  if (refundMethod && !VALID_METHODS.includes(refundMethod)) {
    throw new ValidationError("Invalid refund method.");
  }

  return prisma.$transaction(async (tx) => {
    const sale = await tx.sale.findUnique({
      where: { id: saleId },
      include: { items: true, customer: true },
    });
    if (!sale) throw new ValidationError("Sale does not exist.");

    // Already returned quantities (active returns only).
    const existingReturns = await tx.saleReturn.findMany({
      where: { saleId, status: "ACTIVE" },
      include: { items: true },
    });
    const returnedByProduct = new Map<number, number>();
    for (const r of existingReturns) {
      for (const ri of r.items) {
        returnedByProduct.set(ri.productId, (returnedByProduct.get(ri.productId) ?? 0) + ri.quantity);
      }
    }

    // Aggregate requested quantities by product.
    const requestedByProduct = new Map<number, number>();
    for (const item of items) {
      requestedByProduct.set(item.productId, (requestedByProduct.get(item.productId) ?? 0) + item.quantity);
    }

    const saleItemByProduct = new Map(sale.items.map((si) => [si.productId, si]));

    for (const [productId, qty] of requestedByProduct) {
      const saleItem = saleItemByProduct.get(productId);
      if (!saleItem) {
        throw new ValidationError(`Product ${productId} was not part of this sale.`);
      }
      const alreadyReturned = returnedByProduct.get(productId) ?? 0;
      const remaining = saleItem.quantity - alreadyReturned;
      if (qty > remaining) {
        throw new ValidationError(
          `Return quantity exceeds available quantity for product ${productId}.`
        );
      }
    }

    // Build return items using original sale price and cost.
    const returnItemsData = items.map((item) => {
      const saleItem = saleItemByProduct.get(item.productId)!;
      return {
        productId: item.productId,
        quantity: item.quantity,
        price: saleItem.price,
        costPrice: saleItem.costPrice,
        condition: (item.condition ?? "RESELLABLE") as "RESELLABLE" | "DAMAGED",
      };
    });

    const total = returnItemsData.reduce((sum, ri) => sum + ri.quantity * ri.price, 0);

    if (refundAmount > total + 0.0001) {
      throw new ValidationError("Refund amount cannot exceed return total.");
    }
    if (creditAmount === undefined) {
      creditAmount = total - refundAmount;
    }
    if (Number.isNaN(creditAmount) || creditAmount < 0) {
      throw new ValidationError("Credit amount cannot be negative.");
    }
    if (Math.abs(refundAmount + creditAmount - total) > 0.0001) {
      throw new ValidationError("Refund plus credit must equal return total.");
    }
    if (refundAmount > 0 && !refundMethod) {
      throw new ValidationError("Refund method is required when refunding.");
    }

    const saleReturn = await tx.saleReturn.create({
      data: {
        saleId,
        customerId: sale.customerId,
        total,
        reason: reason ?? null,
        refundMethod: (refundMethod as never) ?? null,
        refundAmount: toDecimal(refundAmount),
        creditAmount: toDecimal(creditAmount),
        status: "ACTIVE",
        userId: userId ?? null,
        items: {
          create: returnItemsData.map((ri) => ({
            productId: ri.productId,
            quantity: ri.quantity,
            price: ri.price,
            costPrice: ri.costPrice,
            condition: ri.condition as never,
          })),
        },
      },
    });

    // Stock increase for resellable items.
    for (const ri of returnItemsData) {
      if (ri.condition === "RESELLABLE") {
        await tx.product.update({
          where: { id: ri.productId },
          data: { stock: { increment: ri.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            productId: ri.productId,
            type: "IN",
            quantity: ri.quantity,
            reason: "Sale return",
            referenceType: "SaleReturn",
            referenceId: saleReturn.id,
            userId: userId ?? null,
          },
        });
      }
    }

    await logAudit({
      userId: userId ?? null,
      action: "CREATE",
      entity: "SaleReturn",
      entityId: saleReturn.id,
      details: `Sale return for sale ${saleId}, total ${total}`,
    });

    return saleReturn;
  });
}

export async function cancelSaleReturn(
  returnId: number,
  userId: number | null,
  role: string,
  reason: string
) {
  if (!["ADMIN", "MANAGER"].includes(role)) {
    throw new ValidationError("You do not have permission to cancel returns.");
  }
  if (!Number.isInteger(returnId) || returnId <= 0) {
    throw new ValidationError("Invalid return.");
  }
  const cancellationReason = reason?.trim();
  if (!cancellationReason) {
    throw new ValidationError("Cancellation reason is required.");
  }

  return prisma.$transaction(async (tx) => {
    const saleReturn = await tx.saleReturn.findUnique({
      where: { id: returnId },
      include: { items: true },
    });
    if (!saleReturn) throw new ValidationError("Return does not exist.");
    if (saleReturn.status === "CANCELLED") {
      throw new ValidationError("Return is already cancelled.");
    }

    // Reverse stock for resellable items.
    for (const item of saleReturn.items) {
      if (item.condition === "RESELLABLE") {
        const result = await tx.product.updateMany({
          where: { id: item.productId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (result.count !== 1) {
          throw new ValidationError(`Insufficient stock to reverse return for product ${item.productId}.`);
        }
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            type: "OUT",
            quantity: item.quantity,
            reason: "Sale return cancellation",
            referenceType: "SaleReturn",
            referenceId: returnId,
            userId: userId ?? null,
          },
        });
      }
    }

    await tx.saleReturn.update({
      where: { id: returnId },
      data: {
        status: "CANCELLED",
        cancelledAt: new Date(),
        cancellationReason,
        cancelledByUserId: userId ?? null,
      },
    });

    await logAudit({
      userId: userId ?? null,
      action: "CANCEL",
      entity: "SaleReturn",
      entityId: returnId,
      details: `Cancelled sale return ${returnId}; reason: ${cancellationReason}`,
    });

    return saleReturn;
  });
}
