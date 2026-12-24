import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { Truck, Search, Plus, Eye, Wallet } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import Pagination from "@/components/ui/pagination";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";

type SearchParams = Promise<{ q?: string; page?: string }>;

export default async function SuppliersPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  const canRecordPayment = ["ADMIN", "MANAGER", "STAFF"].includes(user.role);
  const canCreate = ["ADMIN", "MANAGER"].includes(user.role);
  const locale = await getLocale();
  const t = getTranslations(locale );
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const pageSize = 25;

  const where = q
    ? {
        OR: [
          { name: { contains: q } },
          { email: { contains: q } },
          { phone: { contains: q } },
        ],
      }
    : undefined;

  const [suppliers, total] = await Promise.all([
    prisma.supplier.findMany({
      where,
      orderBy: { name: "asc" },
      include: { _count: { select: { purchases: true, products: true } } },
      take: pageSize,
      skip: (page - 1) * pageSize,
    }),
    prisma.supplier.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.suppliers }]} />
      <PageHeader
        title={t.nav.suppliers}
        description=""
        actions={
          canCreate ? (
            <Link href="/suppliers/new" className={buttonVariants({ size: "sm" })}>
              <Plus className="h-4 w-4" /> {t.suppliers.new}
            </Link>
          ) : undefined
        }
      />

      <form method="get" className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-subtle" />
          <input
            name="q"
            defaultValue={q}
            placeholder={t.common.search}
            className="w-full rounded-md border border-border bg-surface py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-foreground-subtle focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>
        <button type="submit" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          {t.common.search}
        </button>
      </form>

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.name}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.phone}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.email}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.nav.purchases}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.nav.products}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id} className="border-t border-border hover:bg-surface-muted/50 transition-colors">
                  <td className="px-4 py-3 font-medium">{s.name}</td>
                  <td className="px-4 py-3">{s.phone ?? "-"}</td>
                  <td className="px-4 py-3">{s.email ?? "-"}</td>
                  <td className="px-4 py-3"><Badge variant="muted">{s._count.purchases}</Badge></td>
                  <td className="px-4 py-3"><Badge variant="muted">{s._count.products}</Badge></td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center justify-end gap-3">
                      {canRecordPayment && (
                        <Link
                          href={`/payments/new?type=supplier&supplierId=${s.id}`}
                          className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                        >
                          <Wallet className="h-4 w-4" /> {t.actions.recordPayment}
                        </Link>
                      )}
                      <Link
                        href={`/suppliers/${s.id}`}
                        className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                      >
                        <Eye className="h-4 w-4" /> {t.common.view}
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {suppliers.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={<Truck className="h-8 w-8" />}
                      title={t.common.noData}
                      description=""
                      actionLabel={canCreate ? t.suppliers.new : undefined}
                      actionHref={canCreate ? "/suppliers/new" : undefined}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Pagination page={page} totalPages={totalPages} total={total} basePath="/suppliers" params={{ q }} />
    </div>
  );
}
