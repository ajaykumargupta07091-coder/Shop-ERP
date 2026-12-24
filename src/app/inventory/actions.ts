"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { assertRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { ValidationError, isNextControlFlowError } from "@/lib/errors";
import { actionErrorMessage } from "@/lib/action-errors";

export async function adjustStock(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN", "MANAGER"]);

    const productId = Number(formData.get("productId"));
    const type = String(formData.get("type") ?? "ADJUSTMENT");
    const quantity = Number(formData.get("quantity"));
    const reason = String(formData.get("reason") ?? "").trim();

    if (!productId || Number.isNaN(quantity) || quantity === 0) {
      throw new ValidationError("Invalid adjustment.");
    }

    await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product) throw new ValidationError("Product not found.");

      const newStock = product.stock + quantity;
      if (newStock < 0) throw new ValidationError("Stock cannot be negative.");

      await tx.product.update({ where: { id: productId }, data: { stock: newStock } });
      await tx.stockMovement.create({
        data: {
          productId,
          type,
          quantity,
          reason: reason || null,
          userId: user.id,
        },
      });
    });

    await logAudit({
      userId: user.id,
      action: "ADJUST_STOCK",
      entity: "Product",
      entityId: productId,
      details: `type=${type}, quantity=${quantity}, reason=${reason}`,
    });

    revalidatePath("/inventory");
    revalidatePath("/products");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to adjust stock.");
    if (message) return { error: message };
    console.error("Failed to adjust stock:", e);
    throw e;
  }
}