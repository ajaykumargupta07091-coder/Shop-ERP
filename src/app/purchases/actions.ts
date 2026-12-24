"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { createPurchaseRecord } from "@/lib/purchases";
import { assertRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { ValidationError, isNextControlFlowError } from "@/lib/errors";
import { actionErrorMessage } from "@/lib/action-errors";

export async function createPurchase(formData: FormData): Promise<{ error?: string }> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const supplierId = Number(formData.get("supplierId"));
    let items: { productId: number; quantity: number; costPrice: number }[] = [];

    try {
      items = JSON.parse(String(formData.get("items") ?? "[]"));
    } catch {
      throw new ValidationError("Invalid purchase items.");
    }

    const purchase = await createPurchaseRecord({ supplierId, items });

    await logAudit({ userId: user.id, action: "CREATE", entity: "Purchase", entityId: purchase.id, details: `total=${purchase.total}` });
    revalidatePath("/purchases");
    revalidatePath("/products");
    revalidatePath("/dashboard");
    redirect(`/purchases/${purchase.id}`);
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to create purchases.");
    if (message) return { error: message };
    console.error("Failed to create purchase:", e);
    throw e;
  }
}

export async function deletePurchase(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);
    const id = Number(formData.get("id"));
    if (!id) return;

    await prisma.$transaction(async (tx) => {
      const purchase = await tx.purchase.findUnique({
        where: { id },
        include: { items: true, payments: true },
      });
      if (!purchase) return;
      if (purchase.payments.length > 0) {
        throw new ValidationError("Cannot delete a purchase with recorded payments.");
      }

      for (const item of purchase.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      await tx.purchase.delete({ where: { id } });
    });

    await logAudit({ userId: user.id, action: "DELETE", entity: "Purchase", entityId: id });
    revalidatePath("/purchases");
    revalidatePath("/products");
    revalidatePath("/dashboard");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to delete purchases.");
    if (message) return { error: message };
    console.error("Failed to delete purchase:", e);
    throw e;
  }
}
