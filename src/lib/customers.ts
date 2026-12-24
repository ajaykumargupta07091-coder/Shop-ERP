import { prisma } from "./prisma";
import { ValidationError } from "./errors";

export type CustomerInput = {
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
};

function validateCustomer(input: CustomerInput) {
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

export async function createCustomer(input: CustomerInput) {
  const data = validateCustomer(input);

  if (data.email || data.phone) {
    const existing = await prisma.customer.findFirst({
      where: {
        OR: [
          ...(data.email ? [{ email: data.email }] : []),
          ...(data.phone ? [{ phone: data.phone }] : []),
        ],
      },
    });
    if (existing) throw new ValidationError("A customer with this email or phone already exists.");
  }

  return prisma.customer.create({ data });
}

export async function updateCustomer(id: number, input: CustomerInput) {
  const data = validateCustomer(input);

  if (data.email || data.phone) {
    const existing = await prisma.customer.findFirst({
      where: {
        OR: [
          ...(data.email ? [{ email: data.email }] : []),
          ...(data.phone ? [{ phone: data.phone }] : []),
        ],
        NOT: { id },
      },
    });
    if (existing) throw new ValidationError("A customer with this email or phone already exists.");
  }

  return prisma.customer.update({ where: { id }, data });
}

export async function deleteCustomer(id: number) {
  const salesCount = await prisma.sale.count({ where: { customerId: id } });
  if (salesCount > 0) {
    throw new ValidationError("Cannot delete a customer with existing sales.");
  }
  await prisma.customer.delete({ where: { id } });
}
