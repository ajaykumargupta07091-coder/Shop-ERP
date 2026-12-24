import { requireRole, getCurrentUser } from "@/lib/auth";
import PrintButton from "@/components/print-button";
import {
  parseDateRange,
  getSalesReport,
  getPurchaseReport,
  getInventoryReport,
  getProfitLoss,
  getMonthlyRevenue,
  getCustomerOutstandingReport,
  getSupplierOutstandingReport,
  getPaymentCollectionReport,
} from "@/lib/reports";
import { Download } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import Button from "@/components/ui/button";
import StatCard from "@/components/ui/stat-card";
import Badge from "@/components/ui/badge";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";

type SearchParams = Promise<{ from?: string; to?: string }>;

type ChartItem = { month?: string; name?: string; revenue?: number; quantity?: number; [key: string]: string | number | undefined };

function BarChart({ items, valueKey, labelKey }: { items: ChartItem[]; valueKey: string; labelKey: string }) {
  const max = Math.max(...items.map((i) => Number(i[valueKey])), 1);
  return (
    <div className="flex items-end gap-2 h-44">
      {items.map((item, idx) => {
        const value = Number(item[valueKey]);
        const height = Math.max(4, (value / max) * 100);
        return (
          <div key={idx} className="flex flex-col items-center gap-1 flex-1 min-w-0">
            <div className="w-full rounded-t bg-primary/80" style={{ height: `${height}%` }} title={String(value)} />
            <span className="text-[10px] truncate w-full text-center text-foreground-subtle">{item[labelKey]}</span>
          </div>
        );
      })}
    </div>
  );
}

export default async function ReportsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  const user = await getCurrentUser();
  const locale = user?.language && ["en", "hi"].includes(user.language) ? user.language : await getLocale();
  const t = getTranslations(locale );
  const params = await searchParams;
  const { from, to, error } = parseDateRange(params.from, params.to);

  const [salesReport, purchaseReport, inventoryReport, profitLoss, monthlyRevenue, customerOutstandingReport, supplierOutstandingReport, paymentCollectionReport] = await Promise.all([
    getSalesReport({ from, to }),
    getPurchaseReport({ from, to }),
    getInventoryReport(),
    getProfitLoss({ from, to }),
    getMonthlyRevenue({ from, to }),
    getCustomerOutstandingReport(),
    getSupplierOutstandingReport(),
    getPaymentCollectionReport({ from, to }),
  ]);

  const canExport = user?.role === "ADMIN" || user?.role === "MANAGER";

  const fromStr = from.toISOString().slice(0, 10);
  const toStr = to.toISOString().slice(0, 10);

  return (
    <div className="space-y-8 print:text-black">
      <div className="flex items-center justify-between print:hidden">
        <Breadcrumbs items={[{ label: t.nav.reports }]} />
        <PrintButton />
      </div>

      <PageHeader title={t.reports.title} description={t.reports.description} />

      <form method="get" className="flex flex-wrap items-center gap-2 print:hidden">
        <input
          name="from"
          type="date"
          defaultValue={fromStr}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
        <span className="text-foreground-subtle">{t.reports.to}</span>
        <input
          name="to"
          type="date"
          defaultValue={toStr}
          className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
        />
        <Button type="submit" variant="secondary" size="sm">{t.reports.apply}</Button>
        {error && <span className="text-sm text-danger">{error}</span>}
      </form>

      {canExport && (
        <div className="flex flex-wrap gap-2 print:hidden">
          <a href={`/api/reports/export?type=sales&from=${fromStr}&to=${toStr}`}>
            <Button variant="outline" size="sm"><Download className="h-4 w-4" /> {t.reports.export}</Button>
          </a>
          <a href={`/api/reports/export?type=purchases&from=${fromStr}&to=${toStr}`}>
            <Button variant="outline" size="sm"><Download className="h-4 w-4" /> Purchases CSV</Button>
          </a>
          <a href={`/api/reports/export?type=inventory&from=${fromStr}&to=${toStr}`}>
            <Button variant="outline" size="sm"><Download className="h-4 w-4" /> Inventory CSV</Button>
          </a>
          <a href={`/api/reports/export?type=profit&from=${fromStr}&to=${toStr}`}>
            <Button variant="outline" size="sm"><Download className="h-4 w-4" /> Profit CSV</Button>
          </a>
          <a href={`/api/reports/export?type=customer-outstanding&from=${fromStr}&to=${toStr}`}>
            <Button variant="outline" size="sm"><Download className="h-4 w-4" /> Customer Outstanding CSV</Button>
          </a>
          <a href={`/api/reports/export?type=supplier-outstanding&from=${fromStr}&to=${toStr}`}>
            <Button variant="outline" size="sm"><Download className="h-4 w-4" /> Supplier Payable CSV</Button>
          </a>
          <a href={`/api/reports/export?type=payments&from=${fromStr}&to=${toStr}`}>
            <Button variant="outline" size="sm"><Download className="h-4 w-4" /> Payments CSV</Button>
          </a>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">{t.reports.salesSummary}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label={t.reports.revenue} value={salesReport.totalRevenue.toFixed(2)} accent="success" />
          <StatCard label={t.reports.invoices} value={salesReport.invoiceCount} accent="info" />
          <StatCard label={t.reports.discounts} value={salesReport.totalDiscount.toFixed(2)} accent="warning" />
          <StatCard label={t.reports.avgInvoice} value={salesReport.invoiceCount ? (salesReport.totalRevenue / salesReport.invoiceCount).toFixed(2) : "0.00"} accent="primary" />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">{t.reports.monthlyRevenue}</h2>
        <Card>
          {monthlyRevenue.length === 0 ? (
            <p className="text-foreground-subtle">{t.reports.noPayments}</p>
          ) : (
            <BarChart items={monthlyRevenue} valueKey="revenue" labelKey="month" />
          )}
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">{t.reports.topProducts}</h2>
        <Card padding="none">
          {salesReport.topProducts.length === 0 ? (
            <div className="p-6 text-foreground-subtle">No sales in range.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">{t.nav.products}</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">SKU</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.amount}</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">{t.reports.revenue}</th>
                  </tr>
                </thead>
                <tbody>
                  {salesReport.topProducts.map((p) => (
                    <tr key={p.sku} className="border-t border-border">
                      <td className="px-4 py-3 font-medium">{p.name}</td>
                      <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                      <td className="px-4 py-3">{p.quantity}</td>
                      <td className="px-4 py-3">{p.revenue.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">{t.reports.customerWise}</h2>
        <Card padding="none">
          {salesReport.byCustomer.length === 0 ? (
            <div className="p-6 text-foreground-subtle">No sales in range.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Customer</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Invoices</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {salesReport.byCustomer.map((c) => (
                    <tr key={c.name} className="border-t border-border">
                      <td className="px-4 py-3 font-medium">{c.name}</td>
                      <td className="px-4 py-3">{c.count}</td>
                      <td className="px-4 py-3">{c.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">{t.reports.purchaseSummary}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label={t.reports.totalPurchases} value={purchaseReport.totalAmount.toFixed(2)} accent="info" />
          <StatCard label={t.reports.purchaseCount} value={purchaseReport.count} accent="primary" />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">{t.reports.supplierWise}</h2>
        <Card padding="none">
          {purchaseReport.bySupplier.length === 0 ? (
            <div className="p-6 text-foreground-subtle">No purchases in range.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Supplier</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Count</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {purchaseReport.bySupplier.map((s) => (
                    <tr key={s.name} className="border-t border-border">
                      <td className="px-4 py-3 font-medium">{s.name}</td>
                      <td className="px-4 py-3">{s.count}</td>
                      <td className="px-4 py-3">{s.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">{t.reports.inventorySummary}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label={t.reports.stockValuation} value={inventoryReport.totalValuation.toFixed(2)} accent="primary" />
          <StatCard label={t.reports.lowStock} value={inventoryReport.lowStock.length} accent="warning" />
          <StatCard label={t.reports.outOfStock} value={inventoryReport.outOfStock.length} accent="danger" />
        </div>

        {inventoryReport.lowStock.length > 0 && (
          <Card>
            <h3 className="mb-2 font-medium text-foreground">Low Stock Products</h3>
            <ul className="list-disc pl-5 text-sm text-foreground-subtle">
              {inventoryReport.lowStock.map((p) => (
                <li key={p.id}>{p.name} ({p.sku}) - {p.stock} / min {p.minStock}</li>
              ))}
            </ul>
          </Card>
        )}
        {inventoryReport.outOfStock.length > 0 && (
          <Card>
            <h3 className="mb-2 font-medium text-foreground">Out of Stock Products</h3>
            <ul className="list-disc pl-5 text-sm text-foreground-subtle">
              {inventoryReport.outOfStock.map((p) => (
                <li key={p.id}>{p.name} ({p.sku})</li>
              ))}
            </ul>
          </Card>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-foreground">{t.reports.profitLoss}</h2>
          <Badge variant="warning">Estimate</Badge>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label={t.reports.revenue} value={profitLoss.revenue.toFixed(2)} accent="success" />
          <StatCard label={t.reports.cogs} value={profitLoss.cogs.toFixed(2)} accent="danger" />
          <StatCard label={t.reports.grossProfit} value={profitLoss.grossProfit.toFixed(2)} accent="primary" />
          <StatCard label={t.reports.discounts} value={profitLoss.discountTotal.toFixed(2)} accent="warning" />
        </div>
        <Card>
          <p className="text-xs text-foreground-subtle">
            COGS uses the current product cost price multiplied by quantity sold. This is an estimate, not actual profit.
            Historical purchase costs are not tracked per sale. Operating expenses are not included.
          </p>
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">{t.reports.paymentCollection}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label={t.reports.receivedFromCustomers} value={paymentCollectionReport.totalReceived.toFixed(2)} accent="success" />
          <StatCard label={t.reports.paidToSuppliers} value={paymentCollectionReport.totalPaid.toFixed(2)} accent="info" />
          <StatCard label={t.reports.net} value={(paymentCollectionReport.totalReceived - paymentCollectionReport.totalPaid).toFixed(2)} accent="primary" />
        </div>
        <Card padding="none">
          {paymentCollectionReport.payments.length === 0 ? (
            <div className="p-6 text-foreground-subtle">{t.reports.noPayments}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Date</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Type</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Party</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Method</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {paymentCollectionReport.payments.map((p) => (
                    <tr key={p.id} className="border-t border-border">
                      <td className="px-4 py-3">{p.date.toLocaleDateString()}</td>
                      <td className="px-4 py-3">{p.type}</td>
                      <td className="px-4 py-3">{p.type === "CUSTOMER" ? (p.customer?.name ?? "-") : (p.supplier?.name ?? "-")}</td>
                      <td className="px-4 py-3">{p.method}</td>
                      <td className="px-4 py-3">{Number(p.amount).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">{t.reports.customerOutstanding}</h2>
        <Card padding="none">
          {customerOutstandingReport.rows.length === 0 ? (
            <div className="p-6 text-foreground-subtle">{t.reports.noOutstanding}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Customer</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Phone</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Outstanding</th>
                  </tr>
                </thead>
                <tbody>
                  {customerOutstandingReport.rows.map((r) => (
                    <tr key={r.id} className="border-t border-border">
                      <td className="px-4 py-3 font-medium">{r.name}</td>
                      <td className="px-4 py-3">{r.phone ?? "-"}</td>
                      <td className="px-4 py-3">{r.outstanding.toFixed(2)}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-border font-semibold">
                    <td className="px-4 py-3" colSpan={2}>Total</td>
                    <td className="px-4 py-3">{customerOutstandingReport.total.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">{t.reports.supplierPayable}</h2>
        <Card padding="none">
          {supplierOutstandingReport.rows.length === 0 ? (
            <div className="p-6 text-foreground-subtle">{t.reports.noPayable}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-surface-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Supplier</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Phone</th>
                    <th className="px-4 py-3 font-medium text-foreground-subtle">Payable</th>
                  </tr>
                </thead>
                <tbody>
                  {supplierOutstandingReport.rows.map((r) => (
                    <tr key={r.id} className="border-t border-border">
                      <td className="px-4 py-3 font-medium">{r.name}</td>
                      <td className="px-4 py-3">{r.phone ?? "-"}</td>
                      <td className="px-4 py-3">{r.payable.toFixed(2)}</td>
                    </tr>
                  ))}
                  <tr className="border-t border-border font-semibold">
                    <td className="px-4 py-3" colSpan={2}>Total</td>
                    <td className="px-4 py-3">{supplierOutstandingReport.total.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </section>

    </div>
  );
}