"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { updateShopSettings } from "@/lib/settings";
import { assertRole } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { isNextControlFlowError } from "@/lib/errors";
import { actionErrorMessage } from "@/lib/action-errors";

export async function updateShopSettingsAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    const user = await assertRole(["ADMIN"]);
    const settings = await updateShopSettings({
      shopName: String(formData.get("shopName") ?? ""),
      address: String(formData.get("address") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      gstNumber: String(formData.get("gstNumber") ?? ""),
      invoicePrefix: String(formData.get("invoicePrefix") ?? ""),
    });
    await logAudit({
      userId: user.id,
      action: "UPDATE",
      entity: "ShopSetting",
      entityId: 1,
      details: `shopName=${settings.shopName}, prefix=${settings.invoicePrefix}`,
    });
    revalidatePath("/settings");
    revalidatePath("/sales");
    redirect("/settings");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to update settings.");
    if (message) return { error: message };
    console.error("Failed to update settings:", e);
    throw e;
  }
}
