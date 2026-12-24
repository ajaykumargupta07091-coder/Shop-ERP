import { prisma } from "./prisma";
import { ValidationError } from "./errors";

export type CategoryInput = {
  name: string;
};

function validateCategory(input: CategoryInput) {
  const name = input.name.trim();
  if (!name) throw new ValidationError("Name is required.");
  if (name.length > 80) throw new ValidationError("Name is too long.");
  return { name };
}

export async function createCategory(input: CategoryInput) {
  const data = validateCategory(input);
  const existing = await prisma.category.findUnique({ where: { name: data.name } });
  if (existing) throw new ValidationError("A category with this name already exists.");
  return prisma.category.create({ data });
}

export async function updateCategory(id: number, input: CategoryInput) {
  const data = validateCategory(input);
  const existing = await prisma.category.findFirst({
    where: { name: data.name, NOT: { id } },
  });
  if (existing) throw new ValidationError("A category with this name already exists.");
  return prisma.category.update({ where: { id }, data });
}

export async function deleteCategory(id: number) {
  const productsCount = await prisma.product.count({ where: { categoryId: id } });
  if (productsCount > 0) {
    throw new ValidationError("Cannot delete a category with linked products.");
  }
  await prisma.category.delete({ where: { id } });
}
