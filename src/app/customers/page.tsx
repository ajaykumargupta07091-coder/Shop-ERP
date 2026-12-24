import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { Users, Search, Plus, Eye, Wallet } from "lucide-react";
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

export default async function CustomersPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  const canRecordPayment = ["ADMIN", "MANAGER", "STAFF"].includes(user.role);
  const canCreate = ["ADMIN", "MANAGER", "STAFF"].includes(user.role);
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

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: { name: "asc" },
      include: { _count: { select: { sales: true } } },
      take: pageSize,
      skip: (page - 1) * pageSize,
    }),
    prisma.customer.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.customers }]} />
      <PageHeader
        title={t.nav.customers}
        description=""
        actions={
          canCreate ? (
            <Link href="/customers/new" className={buttonVariants({ size: "sm" })}>
              <Plus className="h-4 w-4" /> {t.customers.new}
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
            placeholder={t.common.search + " " + t.nav.customers.toLowerCase()}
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
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.nav.sales}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id} className="border-t border-border hover:bg-surface-muted/50 transition-colors">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3">{c.phone ?? "-"}</td>
                  <td className="px-4 py-3">{c.email ?? "-"}</td>
                  <td className="px-4 py-3">
                    <Badge variant="muted">{c._count.sales}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center justify-end gap-3">
                      {canRecordPayment && (
                        <Link
                          href={`/payments/new?type=customer&customerId=${c.id}`}
                          className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                        >
                          <Wallet className="h-4 w-4" /> {t.actions.recordPayment}
                        </Link>
                      )}
                      <Link
                        href={`/customers/${c.id}`}
                        className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                      >
                        <Eye className="h-4 w-4" /> {t.common.view}
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    <EmptyState
                      icon={<Users className="h-8 w-8" />}
                      title={t.common.noData}
                      description=""
                      actionLabel={canCreate ? t.customers.new : undefined}
                      actionHref={canCreate ? "/customers/new" : undefined}
                    />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Pagination page={page} totalPages={totalPages} total={total} basePath="/customers" params={{ q }} />
    </div>
  );
}
