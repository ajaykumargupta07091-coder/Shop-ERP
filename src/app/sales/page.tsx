import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { Receipt, Search, Plus, Filter, Eye } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import EmptyState from "@/components/ui/empty-state";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import Pagination from "@/components/ui/pagination";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";

type SearchParams = Promise<{ q?: string; from?: string; to?: string; page?: string }>;

export default async function SalesPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  const canCreate = ["ADMIN", "MANAGER", "STAFF"].includes(user.role);
  const locale = await getLocale();
  const t = getTranslations(locale );
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const from = params.from ? new Date(params.from) : null;
  const to = params.to ? new Date(params.to) : null;
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const pageSize = 25;

  const where = {
    AND: [
      q
        ? {
            OR: [
              { customer: { name: { contains: q } } },
              { invoiceNumber: { contains: q } },
              { id: Number.isNaN(Number(q)) ? undefined : Number(q) },
            ],
          }
        : {},
      from ? { date: { gte: from } } : {},
      to ? { date: { lte: to } } : {},
    ],
  };

  const [sales, total] = await Promise.all([
    prisma.sale.findMany({
      where,
      orderBy: { date: "desc" },
      include: { customer: true },
      take: pageSize,
      skip: (page - 1) * pageSize,
    }),
    prisma.sale.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.sales }]} />
      <PageHeader
        title={t.nav.sales}
        description=""
        actions={
          canCreate ? (
            <Link href="/sales/new" className={buttonVariants({ size: "sm" })}>
              <Plus className="h-4 w-4" /> {t.sales.new}
            </Link>
          ) : undefined
        }
      />

      <form method="get" className="flex flex-wrap gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-subtle" />
          <input
            name="q"
            defaultValue={q}
            placeholder={t.common.search}
            className="w-full rounded-md border border-border bg-surface py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-foreground-subtle focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>
        <input
          name="from"
          type="date"
          defaultValue={params.from ?? ""}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
        <input
          name="to"
          type="date"
          defaultValue={params.to ?? ""}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
        <button type="submit" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          <Filter className="h-4 w-4" /> {t.common.filter}
        </button>
      </form>

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.sales.title}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.sales.invoice}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.sales.customer}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.date}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.total}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s.id} className="border-t border-border hover:bg-surface-muted/50 transition-colors">
                  <td className="px-4 py-3 font-medium">#{s.id}</td>
                  <td className="px-4 py-3">{s.invoiceNumber ?? "-"}</td>
                  <td className="px-4 py-3">{s.customer?.name ?? "Walk-in"}</td>
                  <td className="px-4 py-3">{s.date.toLocaleDateString()}</td>
                  <td className="px-4 py-3 font-semibold">{s.total.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/sales/${s.id}`}
                      className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                    >
                      <Eye className="h-4 w-4" /> {t.common.view}
                    </Link>
                  </td>
                </tr>
              ))}
              {sales.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      icon={<Receipt className="h-8 w-8" />}
                      title={t.common.noData}
                      description=""
                      actionLabel={canCreate ? t.sales.new : undefined}
                      actionHref={canCreate ? "/sales/new" : undefined}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Pagination
        page={page}
        totalPages={totalPages}
        total={total}
        basePath="/sales"
        params={{ q, from: params.from, to: params.to }}
      />
    </div>
  );
}
