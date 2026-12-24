import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adjustStock } from "./actions";
import { Plus } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import { Input } from "@/components/ui/input";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";
import ActionForm from "@/components/action-form";

export default async function InventoryPage() {
  const user = await requireRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  const canAdjust = ["ADMIN", "MANAGER"].includes(user.role);
  const locale = await getLocale();
  const t = getTranslations(locale );

  const products = await prisma.product.findMany({ orderBy: { name: "asc" } });
  const movements = await prisma.stockMovement.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { product: true, user: true },
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.inventory }]} />
      <PageHeader title={t.nav.inventory} description="" />

      {canAdjust && (
      <Card>
        <h2 className="mb-3 text-base font-semibold text-foreground">{t.nav.inventory}</h2>
        <ActionForm action={adjustStock} locale={locale} className="grid gap-3 md:grid-cols-4">
          <Select name="productId" required defaultValue="">
            <option value="">{t.common.all}</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
            ))}
          </Select>
          <Select name="type" defaultValue="ADJUSTMENT">
            <option value="ADJUSTMENT">Adjustment</option>
            <option value="IN">Stock In</option>
            <option value="OUT">Stock Out</option>
          </Select>
          <Input name="quantity" type="number" placeholder="Quantity (+/-)" required />
          <Input name="reason" placeholder="Reason" />
          <div className="md:col-span-4">
            <Button type="submit" size="sm"><Plus className="h-4 w-4" /> {t.common.save}</Button>
          </div>
        </ActionForm>
      </Card>
      )}

      <Card padding="none">
        <div className="px-4 py-3 border-b border-border">
          <h2 className="text-base font-semibold text-foreground">{t.nav.inventory}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.date}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.nav.products}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.status}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.amount}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.notes}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.nav.users}</th>
              </tr>
            </thead>
            <tbody>
              {movements.map((m) => (
                <tr key={m.id} className="border-t border-border">
                  <td className="px-4 py-3">{m.createdAt.toISOString().slice(0, 10)}</td>
                  <td className="px-4 py-3 font-medium">{m.product.name}</td>
                  <td className="px-4 py-3">
                    <Badge variant={m.type === "IN" ? "success" : m.type === "OUT" ? "warning" : "muted"}>
                      {m.type}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">{m.quantity}</td>
                  <td className="px-4 py-3">{m.reason ?? "-"}</td>
                  <td className="px-4 py-3">{m.user?.name ?? "-"}</td>
                </tr>
              ))}
              {movements.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-foreground-subtle">{t.common.noData}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}