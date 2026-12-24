"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createCustomer, updateCustomer, deleteCustomer } from "@/lib/customers";
import { assertRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { isNextControlFlowError } from "@/lib/errors";
import { actionErrorMessage } from "@/lib/action-errors";

export async function createCustomerAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER", "STAFF"]);
    const customer = await createCustomer({
      name: String(formData.get("name") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? ""),
      address: String(formData.get("address") ?? ""),
    });

    await logAudit({ userId: user.id, action: "CREATE", entity: "Customer", entityId: customer.id });
    revalidatePath("/customers");
    redirect(`/customers/${customer.id}`);
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to create customers.");
    if (message) return { error: message };
    console.error("Failed to create customer:", e);
    throw e;
  }
}

export async function updateCustomerAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER", "STAFF"]);
    const id = Number(formData.get("id"));
    const customer = await updateCustomer(id, {
      name: String(formData.get("name") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? ""),
      address: String(formData.get("address") ?? ""),
    });

    await logAudit({ userId: user.id, action: "UPDATE", entity: "Customer", entityId: id });
    revalidatePath("/customers");
    revalidatePath(`/customers/${id}`);
    redirect(`/customers/${customer.id}`);
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to update customers.");
    if (message) return { error: message };
    console.error("Failed to update customer:", e);
    throw e;
  }
}

export async function deleteCustomerAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const id = Number(formData.get("id"));
    await deleteCustomer(id);
    await logAudit({ userId: user.id, action: "DELETE", entity: "Customer", entityId: id });
    revalidatePath("/customers");
    redirect("/customers");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to delete customers.");
    if (message) return { error: message };
    console.error("Failed to delete customer:", e);
    throw e;
  }
}