"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { assertRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { ValidationError, isNextControlFlowError } from "@/lib/errors";
import { actionErrorMessage } from "@/lib/action-errors";

export async function createProduct(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const sku = String(formData.get("sku") ?? "").trim();
    const name = String(formData.get("name") ?? "").trim();
    const categoryId = formData.get("categoryId");
    const supplierId = formData.get("supplierId");
    const unit = String(formData.get("unit") ?? "").trim();
    const costPrice = Number(formData.get("costPrice") ?? 0);
    const sellingPrice = Number(formData.get("sellingPrice") ?? 0);
    const stock = Number(formData.get("stock") ?? 0);
    const minStock = Number(formData.get("minStock") ?? 0);

    if (!sku || !name) {
      throw new ValidationError("SKU and name are required.");
    }

    const product = await prisma.product.create({
      data: {
        sku,
        name,
        categoryId: categoryId ? Number(categoryId) : null,
        supplierId: supplierId ? Number(supplierId) : null,
        unit: unit || null,
        costPrice,
        sellingPrice,
        stock,
        minStock,
      },
    });

    await logAudit({ userId: user.id, action: "CREATE", entity: "Product", entityId: product.id, details: `sku=${sku}` });
    revalidatePath("/products");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to manage products.");
    if (message) return { error: message };
    console.error("Failed to create product:", e);
    throw e;
  }
}

export async function updateProduct(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const id = Number(formData.get("id"));
    if (!id) return;

    const sku = String(formData.get("sku") ?? "").trim();
    const name = String(formData.get("name") ?? "").trim();
    const categoryId = formData.get("categoryId");
    const supplierId = formData.get("supplierId");
    const unit = String(formData.get("unit") ?? "").trim();
    const costPrice = Number(formData.get("costPrice") ?? 0);
    const sellingPrice = Number(formData.get("sellingPrice") ?? 0);
    const stock = Number(formData.get("stock") ?? 0);
    const minStock = Number(formData.get("minStock") ?? 0);

    if (!sku || !name) {
      throw new ValidationError("SKU and name are required.");
    }

    await prisma.product.update({
      where: { id },
      data: {
        sku,
        name,
        categoryId: categoryId ? Number(categoryId) : null,
        supplierId: supplierId ? Number(supplierId) : null,
        unit: unit || null,
        costPrice,
        sellingPrice,
        stock,
        minStock,
      },
    });

    await logAudit({ userId: user.id, action: "UPDATE", entity: "Product", entityId: id, details: `sku=${sku}` });
    revalidatePath("/products");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to manage products.");
    if (message) return { error: message };
    console.error("Failed to update product:", e);
    throw e;
  }
}

export async function deleteProduct(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const id = Number(formData.get("id"));
    if (!id) return;

    await prisma.product.delete({ where: { id } });
    await logAudit({ userId: user.id, action: "DELETE", entity: "Product", entityId: id });
    revalidatePath("/products");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to manage products.");
    if (message) return { error: message };
    console.error("Failed to delete product:", e);
    throw e;
  }
}