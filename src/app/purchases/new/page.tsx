import { prisma } from "@/lib/prisma";
import PurchaseForm from "@/components/purchase-form";

import { requireRole } from "@/lib/auth";
import { getLocale } from "@/i18n/server";

export default async function NewPurchasePage() {
  await requireRole(["ADMIN", "MANAGER"]);
  const locale = await getLocale();
  const [suppliers, products] = await Promise.all([
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (suppliers.length === 0 || products.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">New Purchase</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Add at least one supplier and one product before creating a purchase.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">New Purchase</h1>
      <PurchaseForm suppliers={suppliers} products={products} locale={locale} />
    </div>
  );
}
