import { prisma } from "@/lib/prisma";
import { requireRole, getCurrentUser } from "@/lib/auth";
import Link from "next/link";
import {
  Package,
  Warehouse,
  Users,
  Truck,
  ShoppingCart,
  Receipt,
  AlertTriangle,
  ArrowRight,
  Wallet,
} from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import StatCard from "@/components/ui/stat-card";
import Card from "@/components/ui/card";
import Badge from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import EmptyState from "@/components/ui/empty-state";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getTotalCustomerOutstanding, getTotalSupplierPayable, getPaymentsToday, getRecentPayments } from "@/lib/payments";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";

export default async function DashboardPage() {
  await requireRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  const user = await getCurrentUser();
  const locale = user?.language && ["en", "hi"].includes(user.language) ? user.language : await getLocale();
  const t = getTranslations((locale === "hi" ? "hi" : "en") );

  const [productsCount, customersCount, suppliersCount, salesCount, purchasesCount] =
    await Promise.all([
      prisma.product.count(),
      prisma.customer.count(),
      prisma.supplier.count(),
      prisma.sale.count(),
      prisma.purchase.count(),
    ]);

  const [salesAgg, purchasesAgg] = await Promise.all([
    prisma.sale.aggregate({ _sum: { total: true } }),
    prisma.purchase.aggregate({ _sum: { total: true } }),
  ]);

  const totalSales = salesAgg._sum.total ?? 0;
  const totalPurchases = purchasesAgg._sum.total ?? 0;

  const lowStock = await prisma.product.findMany({
    where: { stock: { lte: prisma.product.fields.minStock } },
    orderBy: { stock: "asc" },
    take: 6,
  });

  const recentSales = await prisma.sale.findMany({
    orderBy: { date: "desc" },
    take: 5,
    include: { customer: true },
  });
  const recentPurchases = await prisma.purchase.findMany({
    orderBy: { date: "desc" },
    take: 5,
    include: { supplier: true },
  });

  const [customerOutstanding, supplierPayable, paymentsReceivedToday, paymentsMadeToday, recentPayments] =
    await Promise.all([
      getTotalCustomerOutstanding(),
      getTotalSupplierPayable(),
      getPaymentsToday("CUSTOMER"),
      getPaymentsToday("SUPPLIER"),
      getRecentPayments(5),
    ]);

  const quickActions = [
    { href: "/products#add-product", label: t.actions.addProduct, icon: Package, roles: ["ADMIN", "MANAGER"] },
    { href: "/sales/new", label: t.actions.createSale, icon: Receipt, roles: ["ADMIN", "MANAGER", "STAFF"] },
    { href: "/purchases/new", label: t.actions.createPurchase, icon: ShoppingCart, roles: ["ADMIN", "MANAGER"] },
    { href: "/customers/new", label: t.actions.addCustomer, icon: Users, roles: ["ADMIN", "MANAGER", "STAFF"] },
    { href: "/payments/new", label: t.actions.recordPayment, icon: Wallet, roles: ["ADMIN", "MANAGER", "STAFF"] },
    { href: "/inventory", label: t.nav.inventory, icon: Warehouse, roles: ["ADMIN", "MANAGER", "STAFF", "VIEWER"] },
  ].filter((a) => !user || a.roles.includes(user.role));

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.dashboard }]} />
      <PageHeader
        title={`${t.dashboard.welcome}${user ? `, ${user.name}` : ""}`}
        description={`${new Date().toLocaleDateString(locale === "hi" ? "hi-IN" : "en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}`}
      />

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground">{t.dashboard.quickActions}</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickActions.map((a) => {
            const Icon = a.icon;
            return (
              <Link key={a.href + a.label} href={a.href} className={buttonVariants({ variant: "outline", size: "sm", className: "h-9 px-3 text-sm" })}>
                <Icon className="h-4 w-4" />
                {a.label}
              </Link>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t.dashboard.totalSales} value={totalSales.toFixed(2)} icon={<Receipt className="h-5 w-5" />} accent="success" />
        <StatCard label={t.dashboard.totalPurchases} value={totalPurchases.toFixed(2)} icon={<ShoppingCart className="h-5 w-5" />} accent="info" />
        <StatCard label={t.dashboard.products} value={productsCount} icon={<Package className="h-5 w-5" />} accent="primary" />
        <StatCard label={t.dashboard.customers} value={customersCount} icon={<Users className="h-5 w-5" />} accent="info" hint={`${suppliersCount} ${t.dashboard.suppliers.toLowerCase()}`} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t.dashboard.salesCount} value={salesCount} icon={<Receipt className="h-5 w-5" />} accent="success" />
        <StatCard label={t.dashboard.purchaseCount} value={purchasesCount} icon={<ShoppingCart className="h-5 w-5" />} accent="info" />
        <StatCard label={t.dashboard.lowStock} value={lowStock.length} icon={<AlertTriangle className="h-5 w-5" />} accent="warning" />
        <StatCard label={t.dashboard.suppliers} value={suppliersCount} icon={<Truck className="h-5 w-5" />} accent="primary" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t.dashboard.customerOutstanding} value={Number(customerOutstanding).toFixed(2)} icon={<Users className="h-5 w-5" />} accent="warning" />
        <StatCard label={t.dashboard.supplierPayable} value={Number(supplierPayable).toFixed(2)} icon={<Truck className="h-5 w-5" />} accent="warning" />
        <StatCard label={t.dashboard.paymentsReceivedToday} value={Number(paymentsReceivedToday).toFixed(2)} icon={<Receipt className="h-5 w-5" />} accent="success" />
        <StatCard label={t.dashboard.paymentsMadeToday} value={Number(paymentsMadeToday).toFixed(2)} icon={<ShoppingCart className="h-5 w-5" />} accent="info" />
      </div>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground">{t.dashboard.recentPayments}</h3>
        </div>
        {recentPayments.length === 0 ? (
          <EmptyState title={t.dashboard.noPaymentsYet} description="" />
        ) : (
          <div className="space-y-2">
            {recentPayments.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2">
                <div>
                  <div className="text-sm font-medium text-foreground">
                    {p.type === "CUSTOMER" ? (p.customer?.name ?? "Customer") : (p.supplier?.name ?? "Supplier")}
                  </div>
                  <div className="text-xs text-foreground-subtle">
                    {p.method} · {p.date.toLocaleDateString()}
                  </div>
                </div>
                <div className="text-sm font-semibold text-foreground">{Number(p.amount).toFixed(2)}</div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">{t.dashboard.recentSales}</h3>
            <Link href="/sales" className="text-sm text-primary hover:underline flex items-center gap-1">
              {t.common.view} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentSales.length === 0 ? (
            <EmptyState title={t.dashboard.noSalesYet} description="" />
          ) : (
            <div className="space-y-2">
              {recentSales.map((s) => (
                <Link
                  key={s.id}
                  href={`/sales/${s.id}`}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-2 hover:bg-surface-muted transition-colors"
                >
                  <div>
                    <div className="text-sm font-medium text-foreground">
                      {s.invoiceNumber ?? `Sale #${s.id}`}
                    </div>
                    <div className="text-xs text-foreground-subtle">
                      {s.customer?.name ?? t.common.all} · {s.date.toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-foreground">{s.total.toFixed(2)}</div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">{t.dashboard.recentPurchases}</h3>
            <Link href="/purchases" className="text-sm text-primary hover:underline flex items-center gap-1">
              {t.common.view} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {recentPurchases.length === 0 ? (
            <EmptyState title={t.dashboard.noPurchasesYet} description="" />
          ) : (
            <div className="space-y-2">
              {recentPurchases.map((p) => (
                <Link
                  key={p.id}
                  href={`/purchases/${p.id}`}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-2 hover:bg-surface-muted transition-colors"
                >
                  <div>
                    <div className="text-sm font-medium text-foreground">Purchase #{p.id}</div>
                    <div className="text-xs text-foreground-subtle">
                      {p.supplier?.name ?? "Unknown"} · {p.date.toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-foreground">{p.total.toFixed(2)}</div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {lowStock.length > 0 && (
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">{t.dashboard.lowStockAlerts}</h3>
            <Badge variant="warning">{lowStock.length}</Badge>
          </div>
          <div className="space-y-2">
            {lowStock.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-md border border-warning/30 bg-warning-soft/40 px-3 py-2"
              >
                <div>
                  <div className="text-sm font-medium text-foreground">{p.name}</div>
                  <div className="text-xs text-foreground-subtle">{p.sku}</div>
                </div>
                <div className="text-sm">
                  <span className="font-semibold text-warning">{p.stock}</span>
                  <span className="text-foreground-subtle"> / {t.products.minStock} {p.minStock}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}