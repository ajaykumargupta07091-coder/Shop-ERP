import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSupplierLedger, getSupplierPayable } from "@/lib/payments";
import Card from "@/components/ui/card";
import PageHeader from "@/components/ui/page-header";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

type Props = { params: Promise<{ id: string }> };

export default async function SupplierLedgerPage({ params }: Props) {
  await requireRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  const locale = await getLocale();
  const t = getTranslations(locale );
  const { id } = await params;
  const supplierId = Number(id);
  const supplier = await prisma.supplier.findUnique({ where: { id: supplierId } });
  if (!supplier) notFound();

  const { entries, opening, closing } = await getSupplierLedger(supplierId);
  const payable = await getSupplierPayable(supplierId);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.suppliers, href: "/suppliers" }, { label: supplier.name, href: `/suppliers/${supplierId}` }, { label: t.common.ledger }]} />
      <PageHeader
        title={`${supplier.name} — ${t.common.ledger}`}
        description=""
        actions={<Link href={`/suppliers/${supplierId}`} className={buttonVariants({ variant: "outline", size: "sm" })}>{t.common.back}</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card padding="sm">
          <p className="text-xs text-foreground-subtle">{t.ledger.openingBalance}</p>
          <p className="mt-1 font-semibold">{opening.toFixed(2)}</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-foreground-subtle">{t.ledger.closingBalance}</p>
          <p className="mt-1 font-semibold">{closing.toFixed(2)}</p>
        </Card>
        <Card padding="sm">
          <p className="text-xs text-foreground-subtle">{t.suppliers.payable}</p>
          <p className="mt-1 font-semibold">{Number(payable).toFixed(2)}</p>
        </Card>
      </div>

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.date}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.status}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.reference}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.ledger.debit}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.ledger.credit}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.ledger.balance}</th>
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-6 text-center text-foreground-subtle">{t.ledger.noTransactions}</td></tr>
              ) : (
                entries.map((e, i) => (
                  <tr key={i} className="border-t border-border">
                    <td className="px-4 py-3">{e.date.toLocaleString()}</td>
                    <td className="px-4 py-3">{e.type}</td>
                    <td className="px-4 py-3">{e.reference}</td>
                    <td className="px-4 py-3">{e.debit.toFixed(2)}</td>
                    <td className="px-4 py-3">{e.credit.toFixed(2)}</td>
                    <td className="px-4 py-3 font-semibold">{e.balance.toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}