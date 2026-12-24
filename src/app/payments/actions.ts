"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertRole } from "@/lib/auth";
import {
  createCustomerPayment,
  createSupplierPayment,
  deletePayment,
  type PaymentMethodValue,
} from "@/lib/payments";
import { logAudit } from "@/lib/audit";
import { isNextControlFlowError } from "@/lib/errors";
import { actionErrorMessage, translateActionMessage } from "@/lib/action-errors";

type PaymentActionState = { error?: string };

export async function createRecordPaymentAction(prevState: unknown, formData: FormData) {
  const partyType = String(formData.get("partyType") ?? "customer");
  if (partyType === "supplier") {
    return createSupplierPaymentAction(prevState, formData);
  }
  return createCustomerPaymentAction(prevState, formData);
}

export async function createCustomerPaymentAction(_prevState: unknown, formData: FormData): Promise<PaymentActionState> {
  const customerId = Number(formData.get("customerId"));
  const saleIdRaw = formData.get("saleId");
  const saleId = saleIdRaw ? Number(saleIdRaw) : null;
  const amount = Number(formData.get("amount"));
  const method = String(formData.get("method") ?? "CASH") as PaymentMethodValue;
  const reference = String(formData.get("reference") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  try {
    const user = await assertRole(["ADMIN", "MANAGER", "STAFF"]);
    const payment = await createCustomerPayment({
      customerId,
      saleId,
      amount,
      method,
      reference,
      notes,
      userId: user.id,
    });

    await logAudit({ userId: user.id, action: "CREATE", entity: "Payment", entityId: payment.id });
    revalidatePath(`/customers/${customerId}`);
    revalidatePath(`/customers/${customerId}/ledger`);
    if (saleId) revalidatePath(`/sales/${saleId}`);
    revalidatePath("/dashboard");
    revalidatePath("/reports");
    redirect(saleId ? `/sales/${saleId}` : `/customers/${customerId}`);
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to record payments.");
    if (message) return { error: message };
    console.error("Failed to record customer payment:", e);
    return { error: await translateActionMessage("Failed to record payment. Please try again.") };
  }
}

export async function createSupplierPaymentAction(_prevState: unknown, formData: FormData): Promise<PaymentActionState> {
  const supplierId = Number(formData.get("supplierId"));
  const purchaseIdRaw = formData.get("purchaseId");
  const purchaseId = purchaseIdRaw ? Number(purchaseIdRaw) : null;
  const amount = Number(formData.get("amount"));
  const method = String(formData.get("method") ?? "CASH") as PaymentMethodValue;
  const reference = String(formData.get("reference") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;

  try {
    const user = await assertRole(["ADMIN", "MANAGER", "STAFF"]);
    const payment = await createSupplierPayment({
      supplierId,
      purchaseId,
      amount,
      method,
      reference,
      notes,
      userId: user.id,
    });

    await logAudit({ userId: user.id, action: "CREATE", entity: "Payment", entityId: payment.id });
    revalidatePath(`/suppliers/${supplierId}`);
    revalidatePath(`/suppliers/${supplierId}/ledger`);
    if (purchaseId) revalidatePath(`/purchases/${purchaseId}`);
    revalidatePath("/dashboard");
    revalidatePath("/reports");
    redirect(purchaseId ? `/purchases/${purchaseId}` : `/suppliers/${supplierId}`);
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to record payments.");
    if (message) return { error: message };
    console.error("Failed to record supplier payment:", e);
    return { error: await translateActionMessage("Failed to record payment. Please try again.") };
  }
}

export async function deletePaymentAction(formData: FormData): Promise<PaymentActionState | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const id = Number(formData.get("id"));
    if (!id) return;
    const payment = await (await import("@/lib/prisma")).prisma.payment.findUnique({ where: { id } });
    const customerId = payment?.customerId;
    const supplierId = payment?.supplierId;
    const saleId = payment?.saleId;
    const purchaseId = payment?.purchaseId;

    await deletePayment(id, user.id, user.role);

    if (customerId) {
      revalidatePath(`/customers/${customerId}`);
      revalidatePath(`/customers/${customerId}/ledger`);
    }
    if (supplierId) {
      revalidatePath(`/suppliers/${supplierId}`);
      revalidatePath(`/suppliers/${supplierId}/ledger`);
    }
    if (saleId) revalidatePath(`/sales/${saleId}`);
    if (purchaseId) revalidatePath(`/purchases/${purchaseId}`);
    revalidatePath("/dashboard");
    revalidatePath("/reports");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to delete payments.");
    if (message) return { error: message };
    console.error("Failed to delete payment:", e);
    return { error: await translateActionMessage("Failed to delete payment. Please try again.") };
  }
}
