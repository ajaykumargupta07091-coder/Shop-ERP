import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { deletePurchase } from "../actions";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import DeleteForm from "@/components/delete-form";
import PaymentForm from "@/components/payment-form";
import PaymentStatusBadge from "@/components/payment-status-badge";
import { deletePaymentAction } from "@/app/payments/actions";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";

type Props = { params: Promise<{ id: string }> };

export default async function PurchaseDetailPage({ params }: Props) {
  const user = await requireRole(["ADMIN", "MANAGER", "VIEWER"]);
  const canDelete = ["ADMIN", "MANAGER"].includes(user.role);
  const canRecordPayment = ["ADMIN", "MANAGER"].includes(user.role);
  const locale = await getLocale();
  const t = getTranslations(locale );
  const { id } = await params;
  const purchaseId = Number(id);

  const purchase = await prisma.purchase.findUnique({
    where: { id: purchaseId },
    include: {
      supplier: true,
      items: { include: { product: true } },
      payments: { include: { user: true }, orderBy: { date: "desc" } },
    },
  });

  if (!purchase) notFound();

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.purchases, href: "/purchases" }, { label: `${t.purchases.title} #${purchase.id}` }]} />
      <PageHeader
        title={`Purchase #${purchase.id}`}
        description={purchase.supplier?.name ?? "Unknown supplier"}
        actions={
          <Link href="/purchases" className={buttonVariants({ variant: "outline", size: "sm" })}>
            {t.common.back}
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card padding="sm">
          <p className="text-xs text-foreground-subtle">{t.purchases.supplier}</p>
          <p className="mt-1 font-semibold">{purchase.supplier?.name ?? "Unknown"}</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-foreground-subtle">{t.common.date}</p>
          <p className="mt-1 font-semibold">{purchase.date.toLocaleString()}</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-foreground-subtle">{t.common.total}</p>
          <p className="mt-1 font-semibold">{purchase.total.toFixed(2)}</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-foreground-subtle">{t.purchases.paid}</p>
          <p className="mt-1 font-semibold">{Number(purchase.paidAmount).toFixed(2)}</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-foreground-subtle">{t.purchases.remaining}</p>
          <p className="mt-1 font-semibold">{(purchase.total - Number(purchase.paidAmount)).toFixed(2)}</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-foreground-subtle">{t.common.status}</p>
          <p className="mt-1"><PaymentStatusBadge status={purchase.paymentStatus} locale={locale } /></p>
        </Card>
      </div>

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.nav.products}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">SKU</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.amount}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.purchases.unitPrice}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.subtotal}</th>
              </tr>
            </thead>
            <tbody>
              {purchase.items.map((item) => (
                <tr key={item.id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{item.product.name}</td>
                  <td className="px-4 py-3 font-mono text-xs">{item.product.sku}</td>
                  <td className="px-4 py-3">{item.quantity}</td>
                  <td className="px-4 py-3">{item.costPrice.toFixed(2)}</td>
                  <td className="px-4 py-3 font-semibold">{(item.quantity * item.costPrice).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-semibold text-foreground">{t.purchases.payments}</h2>
        {purchase.payments.length === 0 ? (
          <p className="text-sm text-foreground-subtle">{t.purchases.noPayments}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-muted">
                <tr>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.date}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.method}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.amount}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.reference}</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {purchase.payments.map((p) => (
                  <tr key={p.id} className="border-t border-border">
                    <td className="px-4 py-3">{p.date.toLocaleString()}</td>
                    <td className="px-4 py-3">{p.method}</td>
                    <td className="px-4 py-3">{Number(p.amount).toFixed(2)}</td>
                    <td className="px-4 py-3">{p.reference ?? "-"}</td>
                    <td className="px-4 py-3 text-right">
                      {canDelete && (
                        <DeleteForm action={deletePaymentAction} id={p.id} confirmMessage="Delete this payment?" label="Delete" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {purchase.paymentStatus !== "PAID" && canRecordPayment && (
          <div className="mt-6 border-t border-border pt-4">
            <h3 className="mb-3 text-sm font-semibold text-foreground">{t.purchases.recordPayment}</h3>
            <PaymentForm
              type="supplier"
              supplierId={purchase.supplierId ?? 0}
              purchaseId={purchase.id}
              maxAmount={purchase.total - Number(purchase.paidAmount)}
              locale={locale }
            />
          </div>
        )}
      </Card>

      {canDelete && (
        <div className="flex justify-end">
          <DeleteForm action={deletePurchase} id={purchase.id} confirmMessage={t.confirmations.deletePurchase} label="Delete Purchase" />
        </div>
      )}
    </div>
  );
}