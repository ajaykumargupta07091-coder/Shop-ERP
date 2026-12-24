import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import DeleteForm from "@/components/delete-form";
import { deleteSupplierAction } from "../actions";
import PaymentForm from "@/components/payment-form";
import PaymentStatusBadge from "@/components/payment-status-badge";
import { getSupplierPayable } from "@/lib/payments";
import { BookOpen, Eye, Pencil } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";

type Props = { params: Promise<{ id: string }> };

export default async function SupplierDetailPage({ params }: Props) {
  const user = await requireRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  const canManage = ["ADMIN", "MANAGER"].includes(user.role);
  const canRecordPayment = ["ADMIN", "MANAGER", "STAFF"].includes(user.role);
  const locale = await getLocale();
  const t = getTranslations(locale );
  const { id } = await params;
  const supplierId = Number(id);

  const supplier = await prisma.supplier.findUnique({
    where: { id: supplierId },
    include: { purchases: { orderBy: { date: "desc" } }, products: { orderBy: { name: "asc" } } },
  });

  if (!supplier) notFound();

  const payable = await getSupplierPayable(supplierId);
  const unallocatedAgg = await prisma.payment.aggregate({
    where: { supplierId, type: "SUPPLIER", purchaseId: null },
    _sum: { amount: true },
  });
  const unallocatedPayments = Number(unallocatedAgg._sum.amount ?? 0);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.suppliers, href: "/suppliers" }, { label: supplier.name }]} />
      <PageHeader
        title={supplier.name}
        description={t.suppliers.details}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/suppliers/${supplier.id}/ledger`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <BookOpen className="h-4 w-4" /> {t.common.ledger}
            </Link>
            {canManage && (
              <Link href={`/suppliers/${supplier.id}/edit`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                <Pencil className="h-4 w-4" /> {t.common.edit}
              </Link>
            )}
            {canManage && (
              <DeleteForm action={deleteSupplierAction} id={supplier.id} confirmMessage={t.confirmations.deleteSupplier} label={t.common.delete} />
            )}
          </div>
        }
      />

      <Card>
        <div className="grid gap-2 text-sm">
          <div><span className="font-medium text-foreground-subtle">{t.common.phone}:</span> {supplier.phone ?? "-"}</div>
          <div><span className="font-medium text-foreground-subtle">{t.common.email}:</span> {supplier.email ?? "-"}</div>
          <div><span className="font-medium text-foreground-subtle">{t.common.address}:</span> {supplier.address ?? "-"}</div>
          <div><span className="font-medium text-foreground-subtle">{t.suppliers.payable}:</span> {Number(payable).toFixed(2)}</div>
          <div><span className="font-medium text-foreground-subtle">{t.suppliers.unallocatedPayments}:</span> {unallocatedPayments.toFixed(2)}</div>
        </div>
      </Card>

      {canRecordPayment && (
        <Card>
          <h2 className="mb-3 text-base font-semibold text-foreground">{t.suppliers.recordPayment}</h2>
          <PaymentForm type="supplier" supplierId={supplier.id} maxAmount={Number(payable)} locale={locale } />
        </Card>
      )}

      <Card padding="none">
        <div className="px-4 py-3 border-b border-border">
          <h2 className="text-base font-semibold text-foreground">{t.suppliers.purchaseHistory}</h2>
        </div>
        {supplier.purchases.length === 0 ? (
          <div className="p-6 text-foreground-subtle">{t.suppliers.noPurchasesYet}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-muted">
                <tr>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.purchases.purchaseNumber}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.date}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.total}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.purchases.paid}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.suppliers.invoiceDue}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.status}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {supplier.purchases.map((p) => {
                  const paid = Number(p.paidAmount);
                  const due = Math.max(0, p.total - paid);
                  return (
                    <tr key={p.id} className="border-t border-border">
                      <td className="px-4 py-3 font-medium">#{p.id}</td>
                      <td className="px-4 py-3">{p.date.toLocaleDateString()}</td>
                      <td className="px-4 py-3">{p.total.toFixed(2)}</td>
                      <td className="px-4 py-3">{paid.toFixed(2)}</td>
                      <td className="px-4 py-3">{due.toFixed(2)}</td>
                      <td className="px-4 py-3"><PaymentStatusBadge status={p.paymentStatus} locale={locale} /></td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/purchases/${p.id}`} className="inline-flex items-center gap-1 text-primary hover:underline text-sm">
                          <Eye className="h-4 w-4" /> {t.common.view}
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <h2 className="mb-3 text-base font-semibold text-foreground">{t.nav.products}</h2>
        {supplier.products.length === 0 ? (
          <p className="text-sm text-foreground-subtle">{t.suppliers.noProductsLinked}</p>
        ) : (
          <ul className="list-disc pl-5 text-sm text-foreground">
            {supplier.products.map((p) => (
              <li key={p.id}>{p.sku} - {p.name}</li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
