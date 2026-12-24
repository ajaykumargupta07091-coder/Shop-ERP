import { prisma } from "./prisma";
import { ValidationError } from "./errors";

export type SaleItemInput = {
  productId: number;
  quantity: number;
  price: number;
};

export type CreateSaleInput = {
  customerId: number;
  discount?: number;
  items: SaleItemInput[];
};

export async function createSaleRecord(input: CreateSaleInput) {
  const { customerId, discount = 0, items } = input;

  if (!Number.isInteger(customerId) || customerId <= 0) {
    throw new ValidationError("A valid customer is required.");
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationError("At least one product is required.");
  }

  if (typeof discount !== "number" || Number.isNaN(discount) || discount < 0) {
    throw new ValidationError("Discount cannot be negative.");
  }

  for (const item of items) {
    if (!Number.isInteger(item.productId) || item.productId <= 0) {
      throw new ValidationError("Invalid product.");
    }
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new ValidationError("Quantity must be a positive integer.");
    }
    if (typeof item.price !== "number" || Number.isNaN(item.price) || item.price < 0) {
      throw new ValidationError("Selling price cannot be negative.");
    }
  }

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) {
    throw new ValidationError("Customer does not exist.");
  }

  const productIds = items.map((item) => item.productId);
  const products = await prisma.product.findMany({ where: { id: { in: productIds } } });
  if (products.length !== new Set(productIds).size) {
    throw new ValidationError("One or more products do not exist.");
  }

  const productById = new Map(products.map((product) => [product.id, product]));

  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.price, 0);
  if (discount > subtotal) {
    throw new ValidationError("Discount cannot exceed subtotal.");
  }
  const total = subtotal - discount;

  return prisma.$transaction(async (tx) => {
    for (const item of items) {
      const result = await tx.product.updateMany({
        where: { id: item.productId, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
      if (result.count !== 1) {
        throw new ValidationError(`Insufficient stock for product ${item.productId}.`);
      }
    }

    const sale = await tx.sale.create({
      data: {
        customerId,
        discount,
        total,
        items: {
          create: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price,
            costPrice: productById.get(item.productId)?.costPrice ?? 0,
          })),
        },
      },
    });

    const settings = await tx.shopSetting.findUnique({ where: { id: 1 } });
    const invoicePrefix = settings?.invoicePrefix ?? "INV-";
    const invoiceNumber = `${invoicePrefix}${String(sale.id).padStart(6, "0")}`;
    const updated = await tx.sale.update({
      where: { id: sale.id },
      data: { invoiceNumber },
    });

    return updated;
  });
}
