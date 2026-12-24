"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSaleRecord } from "@/lib/sales";
import { createSaleReturn, cancelSaleReturn } from "@/lib/returns";
import { assertRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { ValidationError, isNextControlFlowError } from "@/lib/errors";
import { actionErrorMessage } from "@/lib/action-errors";
import type { PaymentMethod } from "@prisma/client";

export async function createSale(formData: FormData): Promise<{ error?: string }> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER", "STAFF"]);
    const customerId = Number(formData.get("customerId"));
    const discount = Number(formData.get("discount") ?? 0);

    let items: { productId: number; quantity: number; price: number }[] = [];
    try {
      items = JSON.parse(String(formData.get("items") ?? "[]"));
    } catch {
      throw new ValidationError("Invalid sale items.");
    }

    const sale = await createSaleRecord({ customerId, discount, items });

    await logAudit({ userId: user.id, action: "CREATE", entity: "Sale", entityId: sale.id, details: `total=${sale.total}` });
    revalidatePath("/sales");
    revalidatePath("/products");
    revalidatePath("/dashboard");
    redirect(`/sales/${sale.id}`);
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to create sales.");
    if (message) return { error: message };
    console.error("Failed to create sale:", e);
    throw e;
  }
}

export async function deleteSale(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const id = Number(formData.get("id"));
    if (!id) return;

    await prisma.$transaction(async (tx) => {
      const sale = await tx.sale.findUnique({
        where: { id },
        include: { items: true, payments: true },
      });
      if (!sale) return;
      if (sale.payments.length > 0) {
        throw new ValidationError("Cannot delete a sale with recorded payments.");
      }

      for (const item of sale.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }

      await tx.sale.delete({ where: { id } });
    });

    await logAudit({ userId: user.id, action: "DELETE", entity: "Sale", entityId: id });
    revalidatePath("/sales");
    revalidatePath("/products");
    revalidatePath("/dashboard");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to delete sales.");
    if (message) return { error: message };
    console.error("Failed to delete sale:", e);
    throw e;
  }
}

export async function createSaleReturnAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER", "STAFF"]);
    const saleId = Number(formData.get("saleId"));
    const reason = String(formData.get("reason") ?? "").trim();
    const refundAmount = Number(formData.get("refundAmount") ?? 0);
    const creditAmount = Number(formData.get("creditAmount") ?? 0);
    const refundMethod = String(formData.get("refundMethod") ?? "").trim() || undefined;

    let items: { productId: number; quantity: number; condition: "RESELLABLE" | "DAMAGED" }[] = [];
    try {
      items = JSON.parse(String(formData.get("items") ?? "[]"));
    } catch {
      throw new ValidationError("Invalid return items.");
    }

    await createSaleReturn({
      saleId,
      items,
      reason: reason || undefined,
      refundAmount,
      creditAmount,
      refundMethod: refundMethod ? (refundMethod as PaymentMethod) : undefined,
      userId: user.id,
    });

    revalidatePath("/sales");
    revalidatePath(`/sales/${saleId}`);
    revalidatePath("/products");
    revalidatePath("/dashboard");
    revalidatePath("/customers");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to create sale returns.");
    if (message) return { error: message };
    console.error("Failed to create sale return:", e);
    throw e;
  }
}

export async function cancelSaleReturnAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const id = Number(formData.get("id"));
    const reason = String(formData.get("reason") ?? "").trim();
    if (!reason) throw new ValidationError("Cancellation reason is required.");

    await cancelSaleReturn(id, user.id, user.role, reason);

    revalidatePath("/sales");
    revalidatePath("/products");
    revalidatePath("/dashboard");
    revalidatePath("/customers");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to cancel returns.");
    if (message) return { error: message };
    console.error("Failed to cancel sale return:", e);
    throw e;
  }
}
