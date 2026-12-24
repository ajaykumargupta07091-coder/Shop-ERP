"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createCategory, updateCategory, deleteCategory } from "@/lib/categories";
import { assertRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { isNextControlFlowError } from "@/lib/errors";
import { actionErrorMessage } from "@/lib/action-errors";

export async function createCategoryAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const category = await createCategory({
      name: String(formData.get("name") ?? ""),
    });
    await logAudit({ userId: user.id, action: "CREATE", entity: "Category", entityId: category.id });
    revalidatePath("/categories");
    revalidatePath("/products");
    redirect("/categories");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to manage categories.");
    if (message) return { error: message };
    console.error("Failed to create category:", e);
    throw e;
  }
}

export async function updateCategoryAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const id = Number(formData.get("id"));
    const category = await updateCategory(id, {
      name: String(formData.get("name") ?? ""),
    });
    await logAudit({ userId: user.id, action: "UPDATE", entity: "Category", entityId: category.id });
    revalidatePath("/categories");
    revalidatePath("/products");
    redirect("/categories");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to manage categories.");
    if (message) return { error: message };
    console.error("Failed to update category:", e);
    throw e;
  }
}

export async function deleteCategoryAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const id = Number(formData.get("id"));
    await deleteCategory(id);
    await logAudit({ userId: user.id, action: "DELETE", entity: "Category", entityId: id });
    revalidatePath("/categories");
    revalidatePath("/products");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to manage categories.");
    if (message) return { error: message };
    console.error("Failed to delete category:", e);
    throw e;
  }
}
