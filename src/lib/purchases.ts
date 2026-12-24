import { prisma } from "./prisma";
import { ValidationError } from "./errors";

export type PurchaseItemInput = {
  productId: number;
  quantity: number;
  costPrice: number;
};

export type CreatePurchaseInput = {
  supplierId: number;
  items: PurchaseItemInput[];
};

export async function createPurchaseRecord(input: CreatePurchaseInput) {
  const { supplierId, items } = input;

  if (!Number.isInteger(supplierId) || supplierId <= 0) {
    throw new ValidationError("A valid supplier is required.");
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationError("At least one product is required.");
  }

  for (const item of items) {
    if (!Number.isInteger(item.productId) || item.productId <= 0) {
      throw new ValidationError("Invalid product.");
    }
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new ValidationError("Quantity must be a positive integer.");
    }
    if (typeof item.costPrice !== "number" || Number.isNaN(item.costPrice) || item.costPrice < 0) {
      throw new ValidationError("Purchase price cannot be negative.");
    }
  }

  const supplier = await prisma.supplier.findUnique({ where: { id: supplierId } });
  if (!supplier) {
    throw new ValidationError("Supplier does not exist.");
  }

  const productIds = items.map((item) => item.productId);
  const products = await prisma.product.findMany({ where: { id: { in: productIds } } });
  if (products.length !== new Set(productIds).size) {
    throw new ValidationError("One or more products do not exist.");
  }

  const total = items.reduce((sum, item) => sum + item.quantity * item.costPrice, 0);

  return prisma.$transaction(async (tx) => {
    const purchase = await tx.purchase.create({
      data: {
        supplierId,
        total,
        items: {
          create: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            costPrice: item.costPrice,
          })),
        },
      },
    });

    for (const item of items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }

    return purchase;
  });
}
