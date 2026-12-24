import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import PrintButton from "@/components/print-button";
import Card from "@/components/ui/card";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";

type Props = { params: Promise<{ id: string }> };

export default async function PaymentReceiptPage({ params }: Props) {
  await requireRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  const locale = await getLocale();
  const t = getTranslations(locale );
  const { id } = await params;
  const paymentId = Number(id);
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { customer: true, supplier: true, sale: true, purchase: true, user: true },
  });
  if (!payment) notFound();

  const party = payment.type === "CUSTOMER" ? payment.customer?.name : payment.supplier?.name;
  const ref = payment.type === "CUSTOMER"
    ? (payment.sale ? (payment.sale.invoiceNumber ?? `Sale #${payment.sale.id}`) : "Advance / On Account")
    : (payment.purchase ? `Purchase #${payment.purchase.id}` : "Advance / On Account");

  return (
    <div className="mx-auto max-w-2xl space-y-6 print:max-w-none">
      <div className="flex items-center justify-between print:hidden">
        <Breadcrumbs items={[{ label: t.nav.payments }, { label: `${t.payments.receipt} #${payment.id}` }]} />
        <PrintButton />
      </div>
      <Card className="print:border-0 print:shadow-none">
        <div className="mb-6 text-center">
          <div className="text-xl font-bold text-foreground">Gupta Hardware</div>
          <div className="text-sm text-foreground-subtle">{t.payments.receipt}</div>
        </div>
        <div className="space-y-2 text-sm">
          <div><span className="font-medium">{t.payments.receipt} #:</span> {payment.id}</div>
          <div><span className="font-medium">{t.common.date}:</span> {payment.date.toLocaleString()}</div>
          <div><span className="font-medium">{t.common.status}:</span> {payment.type}</div>
          <div><span className="font-medium">{t.common.name}:</span> {party ?? "-"}</div>
          <div><span className="font-medium">{t.common.reference}:</span> {ref}</div>
          <div><span className="font-medium">{t.common.method}:</span> {payment.method}</div>
          {payment.reference && <div><span className="font-medium">{t.common.reference}:</span> {payment.reference}</div>}
          {payment.notes && <div><span className="font-medium">{t.common.notes}:</span> {payment.notes}</div>}
          <div className="mt-4 text-lg font-bold text-foreground">{t.common.amount}: {Number(payment.amount).toFixed(2)}</div>
        </div>
      </Card>
    </div>
  );
}