import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteSale } from "../actions";
import SaleReturnForm from "@/components/sale-return-form";
import CancelSaleReturnForm from "@/components/cancel-sale-return-form";
import PaymentForm from "@/components/payment-form";
import PaymentStatusBadge from "@/components/payment-status-badge";
import DeleteForm from "@/components/delete-form";
import { deletePaymentAction } from "@/app/payments/actions";
import PrintButton from "@/components/print-button";
import Card from "@/components/ui/card";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";
import { getShopSettings } from "@/lib/settings";

type Props = { params: Promise<{ id: string }> };

export default async function SaleInvoicePage({ params }: Props) {
  const user = await requireRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  const canDelete = ["ADMIN", "MANAGER"].includes(user.role);
  const canRecordPayment = ["ADMIN", "MANAGER", "STAFF"].includes(user.role);
  const canCreateReturn = ["ADMIN", "MANAGER", "STAFF"].includes(user.role);
  const canCancelReturn = ["ADMIN", "MANAGER"].includes(user.role);
  const locale = await getLocale();
  const t = getTranslations(locale );
  const settings = await getShopSettings();
  const { id } = await params;
  const saleId = Number(id);

  const sale = await prisma.sale.findUnique({
    where: { id: saleId },
    include: {
      customer: true,
      items: { include: { product: true } },
      payments: { include: { user: true }, orderBy: { date: "desc" } },
      saleReturns: { include: { items: { include: { product: true } }, user: true, cancelledBy: true }, orderBy: { date: "desc" } },
    },
  });

  if (!sale) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6 print:max-w-none">
      <div className="flex items-center justify-between print:hidden">
        <Breadcrumbs items={[{ label: t.nav.sales, href: "/sales" }, { label: `${t.sales.title} #${sale.id}` }]} />
        <div className="flex gap-2">
          <PrintButton />
          {canDelete && <DeleteForm action={deleteSale} id={sale.id} confirmMessage={t.confirmations.deleteSale} label={t.common.delete} locale={locale} />}
        </div>
      </div>

      <Card className="print:border-0 print:shadow-none">
        <div className="mb-6 flex items-start justify-between border-b border-border pb-4">
          <div>
            <div className="text-xl font-bold text-foreground">{settings.shopName}</div>
            <div className="text-sm text-foreground-subtle">{t.sales.invoice}</div>
          </div>
          <div className="text-right text-sm">
            <div><span className="font-medium">{t.sales.invoice}:</span> {sale.invoiceNumber ?? `INV-${sale.id}`}</div>
            <div><span className="font-medium">{t.common.date}:</span> {sale.date.toLocaleString()}</div>
          </div>
        </div>

        <div className="mb-6 grid gap-1 text-sm">
          <div><span className="font-medium">{t.sales.customer}:</span> {sale.customer?.name ?? t.sales.walkIn}</div>
          {sale.customer?.phone && <div><span className="font-medium">{t.common.phone}:</span> {sale.customer.phone}</div>}
          {sale.customer?.email && <div><span className="font-medium">{t.common.email}:</span> {sale.customer.email}</div>}
          {sale.customer?.address && <div><span className="font-medium">{t.common.address}:</span> {sale.customer.address}</div>}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="py-2 font-medium text-foreground-subtle">{t.nav.products}</th>
                <th className="py-2 font-medium text-foreground-subtle">SKU</th>
                <th className="py-2 font-medium text-foreground-subtle">{t.common.amount}</th>
                <th className="py-2 font-medium text-foreground-subtle">{t.purchases.unitPrice}</th>
                <th className="py-2 text-right font-medium text-foreground-subtle">{t.common.subtotal}</th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((item) => (
                <tr key={item.id} className="border-b border-border/60">
                  <td className="py-2">{item.product.name}</td>
                  <td className="py-2 font-mono text-xs">{item.product.sku}</td>
                  <td className="py-2">{item.quantity}</td>
                  <td className="py-2">{item.price.toFixed(2)}</td>
                  <td className="py-2 text-right">{(item.quantity * item.price).toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 space-y-1 text-right text-sm">
          <div>{t.common.subtotal}: {(sale.total + sale.discount).toFixed(2)}</div>
          <div>{t.common.discount}: {sale.discount.toFixed(2)}</div>
          <div className="text-lg font-bold text-foreground">{t.common.total}: {sale.total.toFixed(2)}</div>
          <div className="mt-2 flex items-center justify-end gap-3 text-sm">
            <span>{t.sales.paid}: {Number(sale.paidAmount).toFixed(2)}</span>
            <span>{t.sales.remaining}: {(sale.total - Number(sale.paidAmount)).toFixed(2)}</span>
            <PaymentStatusBadge status={sale.paymentStatus} locale={locale } />
          </div>
        </div>
      </Card>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">{t.sales.payments}</h2>
        </div>
        {sale.payments.length === 0 ? (
          <p className="text-sm text-foreground-subtle">{t.sales.noPayments}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="py-2 font-medium text-foreground-subtle">{t.common.date}</th>
                  <th className="py-2 font-medium text-foreground-subtle">{t.common.method}</th>
                  <th className="py-2 font-medium text-foreground-subtle">{t.common.amount}</th>
                  <th className="py-2 font-medium text-foreground-subtle">{t.common.reference}</th>
                  <th className="py-2"></th>
                </tr>
              </thead>
              <tbody>
                {sale.payments.map((p) => (
                  <tr key={p.id} className="border-b border-border/60">
                    <td className="py-2">{p.date.toLocaleString()}</td>
                    <td className="py-2">{p.method}</td>
                    <td className="py-2">{Number(p.amount).toFixed(2)}</td>
                    <td className="py-2">{p.reference ?? "-"}</td>
                    <td className="py-2 text-right">
                      <a href={`/payments/${p.id}/receipt`} className="text-primary hover:underline text-sm mr-2">{t.payments.receipt}</a>
                      {canDelete && (
                        <DeleteForm action={deletePaymentAction} id={p.id} confirmMessage={t.confirmations.deletePayment} label={t.common.delete} locale={locale} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {sale.paymentStatus !== "PAID" && canRecordPayment && (
          <div className="mt-6 border-t border-border pt-4">
            <h3 className="mb-3 text-sm font-semibold text-foreground">{t.sales.recordPayment}</h3>
            <PaymentForm
              type="customer"
              customerId={sale.customerId ?? 0}
              saleId={sale.id}
              maxAmount={sale.total - Number(sale.paidAmount)}
              locale={locale }
            />
          </div>
        )}
      </Card>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">{t.sales.returns}</h2>
        </div>
        {sale.saleReturns.length === 0 ? (
          <p className="text-sm text-foreground-subtle">{t.common.noData}</p>
        ) : (
          <div className="space-y-4">
            {sale.saleReturns.map((r) => (
              <div key={r.id} className="rounded-md border border-border p-3 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{t.sales.returnNumber} #{r.id}</span>
                  <span>{r.status === "ACTIVE" ? t.sales.returnStatusActive : t.sales.returnStatusCancelled}</span>
                </div>
                <div className="text-sm text-foreground-subtle">
                  {t.common.total}: {Number(r.total).toFixed(2)} · {t.sales.refund}: {Number(r.refundAmount).toFixed(2)} · {t.sales.credit}: {Number(r.creditAmount).toFixed(2)}
                </div>
                {r.reason && <div className="text-sm">{r.reason}</div>}
                <ul className="text-sm space-y-1">
                  {r.items.map((item) => (
                    <li key={item.id}>
                      {item.product.name} · {item.quantity} · {item.condition === "RESELLABLE" ? t.sales.resellable : t.sales.damaged}
                    </li>
                  ))}
                </ul>
                {r.status === "ACTIVE" && canCancelReturn && (
                  <CancelSaleReturnForm returnId={r.id} locale={locale} />
                )}
                {r.status === "CANCELLED" && r.cancellationReason && (
                  <div className="text-sm text-foreground-subtle">{t.sales.cancelledLabel}: {r.cancellationReason}</div>
                )}
              </div>
            ))}
          </div>
        )}
        {canCreateReturn && (
          <div className="mt-6 border-t border-border pt-4">
            <SaleReturnForm
              saleId={sale.id}
              items={sale.items.map((item) => ({
                productId: item.productId,
                productName: item.product.name,
                sku: item.product.sku,
                quantity: item.quantity,
                price: Number(item.price),
              }))}
              locale={locale}
            />
          </div>
        )}
      </Card>
    </div>
  );
}