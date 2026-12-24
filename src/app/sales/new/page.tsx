import { prisma } from "@/lib/prisma";
import SaleForm from "@/components/sale-form";

import { requireRole } from "@/lib/auth";
import { getLocale } from "@/i18n/server";

export default async function NewSalePage() {
  await requireRole(["ADMIN", "MANAGER", "STAFF"]);
  const locale = await getLocale();
  const [customers, products] = await Promise.all([
    prisma.customer.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (customers.length === 0 || products.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">New Sale</h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          Add at least one customer and one product before creating a sale.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">New Sale</h1>
      <SaleForm customers={customers} products={products} locale={locale} />
    </div>
  );
}
