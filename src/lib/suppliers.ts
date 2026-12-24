import { prisma } from "./prisma";
import { ValidationError } from "./errors";

export type SupplierInput = {
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
};

function validateSupplier(input: SupplierInput) {
  const name = input.name.trim();
  if (!name) throw new ValidationError("Name is required.");

  const email = input.email?.trim() || null;
  const phone = input.phone?.trim() || null;

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ValidationError("Invalid email format.");
  }
  if (phone && !/^[0-9+()\-\s]{7,20}$/.test(phone)) {
    throw new ValidationError("Invalid phone number.");
  }

  return { name, phone, email, address: input.address?.trim() || null };
}

export async function createSupplier(input: SupplierInput) {
  const data = validateSupplier(input);

  if (data.email || data.phone) {
    const existing = await prisma.supplier.findFirst({
      where: {
        OR: [
          ...(data.email ? [{ email: data.email }] : []),
          ...(data.phone ? [{ phone: data.phone }] : []),
        ],
      },
    });
    if (existing) throw new ValidationError("A supplier with this email or phone already exists.");
  }

  return prisma.supplier.create({ data });
}

export async function updateSupplier(id: number, input: SupplierInput) {
  const data = validateSupplier(input);

  if (data.email || data.phone) {
    const existing = await prisma.supplier.findFirst({
      where: {
        OR: [
          ...(data.email ? [{ email: data.email }] : []),
          ...(data.phone ? [{ phone: data.phone }] : []),
        ],
        NOT: { id },
      },
    });
    if (existing) throw new ValidationError("A supplier with this email or phone already exists.");
  }

  return prisma.supplier.update({ where: { id }, data });
}

export async function deleteSupplier(id: number) {
  const [purchasesCount, productsCount] = await Promise.all([
    prisma.purchase.count({ where: { supplierId: id } }),
    prisma.product.count({ where: { supplierId: id } }),
  ]);
  if (purchasesCount > 0 || productsCount > 0) {
    throw new ValidationError("Cannot delete a supplier with existing purchases or products.");
  }
  await prisma.supplier.delete({ where: { id } });
}
