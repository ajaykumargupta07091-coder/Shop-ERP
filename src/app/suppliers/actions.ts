"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupplier, updateSupplier, deleteSupplier } from "@/lib/suppliers";
import { assertRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { isNextControlFlowError } from "@/lib/errors";
import { actionErrorMessage } from "@/lib/action-errors";

export async function createSupplierAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const supplier = await createSupplier({
      name: String(formData.get("name") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? ""),
      address: String(formData.get("address") ?? ""),
    });

    await logAudit({ userId: user.id, action: "CREATE", entity: "Supplier", entityId: supplier.id });
    revalidatePath("/suppliers");
    redirect(`/suppliers/${supplier.id}`);
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to create suppliers.");
    if (message) return { error: message };
    console.error("Failed to create supplier:", e);
    throw e;
  }
}

export async function updateSupplierAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const id = Number(formData.get("id"));
    const supplier = await updateSupplier(id, {
      name: String(formData.get("name") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? ""),
      address: String(formData.get("address") ?? ""),
    });

    await logAudit({ userId: user.id, action: "UPDATE", entity: "Supplier", entityId: id });
    revalidatePath("/suppliers");
    revalidatePath(`/suppliers/${id}`);
    redirect(`/suppliers/${supplier.id}`);
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to update suppliers.");
    if (message) return { error: message };
    console.error("Failed to update supplier:", e);
    throw e;
  }
}

export async function deleteSupplierAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const id = Number(formData.get("id"));
    await deleteSupplier(id);
    await logAudit({ userId: user.id, action: "DELETE", entity: "Supplier", entityId: id });
    revalidatePath("/suppliers");
    redirect("/suppliers");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to delete suppliers.");
    if (message) return { error: message };
    console.error("Failed to delete supplier:", e);
    throw e;
  }
}