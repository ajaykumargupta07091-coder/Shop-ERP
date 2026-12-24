import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import DeleteForm from "@/components/delete-form";
import { deleteCustomerAction } from "../actions";
import PaymentForm from "@/components/payment-form";
import PaymentStatusBadge from "@/components/payment-status-badge";
import { getCustomerOutstanding } from "@/lib/payments";
import { BookOpen, Eye, Pencil } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";

type Props = { params: Promise<{ id: string }> };

export default async function CustomerDetailPage({ params }: Props) {
  const user = await requireRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  const canEdit = ["ADMIN", "MANAGER", "STAFF"].includes(user.role);
  const canDelete = ["ADMIN", "MANAGER"].includes(user.role);
  const canRecordPayment = ["ADMIN", "MANAGER", "STAFF"].includes(user.role);
  const locale = await getLocale();
  const t = getTranslations(locale );
  const { id } = await params;
  const customerId = Number(id);

  const customer = await prisma.customer.findUnique({
    where: { id: customerId },
    include: { sales: { orderBy: { date: "desc" }, include: { items: { include: { product: true } } } } },
  });

  if (!customer) notFound();

  const outstanding = await getCustomerOutstanding(customerId);
  const unallocatedAgg = await prisma.payment.aggregate({
    where: { customerId, type: "CUSTOMER", saleId: null },
    _sum: { amount: true },
  });
  const unallocatedCredits = Number(unallocatedAgg._sum.amount ?? 0);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.customers, href: "/customers" }, { label: customer.name }]} />
      <PageHeader
        title={customer.name}
        description={t.customers.details}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/customers/${customer.id}/ledger`} className={buttonVariants({ variant: "outline", size: "sm" })}>
              <BookOpen className="h-4 w-4" /> {t.common.ledger}
            </Link>
            {canEdit && (
              <Link href={`/customers/${customer.id}/edit`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                <Pencil className="h-4 w-4" /> {t.common.edit}
              </Link>
            )}
            {canDelete && (
              <DeleteForm action={deleteCustomerAction} id={customer.id} confirmMessage={t.confirmations.deleteCustomer} label={t.common.delete} />
            )}
          </div>
        }
      />

      <Card>
        <div className="grid gap-2 text-sm">
          <div><span className="font-medium text-foreground-subtle">{t.common.phone}:</span> {customer.phone ?? "-"}</div>
          <div><span className="font-medium text-foreground-subtle">{t.common.email}:</span> {customer.email ?? "-"}</div>
          <div><span className="font-medium text-foreground-subtle">{t.common.address}:</span> {customer.address ?? "-"}</div>
          <div><span className="font-medium text-foreground-subtle">{t.customers.outstanding}:</span> {Number(outstanding).toFixed(2)}</div>
          <div><span className="font-medium text-foreground-subtle">{t.customers.unallocatedCredits}:</span> {unallocatedCredits.toFixed(2)}</div>
        </div>
      </Card>

      {canRecordPayment && (
        <Card>
          <h2 className="mb-3 text-base font-semibold text-foreground">{t.customers.recordPayment}</h2>
          <PaymentForm type="customer" customerId={customer.id} maxAmount={Number(outstanding)} locale={locale } />
        </Card>
      )}

      <Card padding="none">
        <div className="px-4 py-3 border-b border-border">
          <h2 className="text-base font-semibold text-foreground">{t.customers.salesHistory}</h2>
        </div>
        {customer.sales.length === 0 ? (
          <div className="p-6 text-foreground-subtle">{t.customers.noSalesYet}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-muted">
                <tr>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.sales.invoice}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.date}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.total}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.sales.paid}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.customers.invoiceDue}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.status}</th>
                  <th className="px-4 py-3 font-medium text-foreground-subtle text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody>
                {customer.sales.map((s) => {
                  const paid = Number(s.paidAmount);
                  const due = Math.max(0, s.total - paid);
                  return (
                    <tr key={s.id} className="border-t border-border">
                      <td className="px-4 py-3 font-medium">{s.invoiceNumber ?? `#${s.id}`}</td>
                      <td className="px-4 py-3">{s.date.toLocaleDateString()}</td>
                      <td className="px-4 py-3">{s.total.toFixed(2)}</td>
                      <td className="px-4 py-3">{paid.toFixed(2)}</td>
                      <td className="px-4 py-3">{due.toFixed(2)}</td>
                      <td className="px-4 py-3"><PaymentStatusBadge status={s.paymentStatus} locale={locale} /></td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/sales/${s.id}`} className="inline-flex items-center gap-1 text-primary hover:underline text-sm">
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
    </div>
  );
}