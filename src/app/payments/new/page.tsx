import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getCustomersWithOutstanding, getSuppliersWithPayable } from "@/lib/payments";
import PageHeader from "@/components/ui/page-header";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import Card from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import RecordPaymentForm from "@/components/record-payment-form";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";

type SearchParams = Promise<{ type?: string; customerId?: string; supplierId?: string }>;

export default async function NewPaymentPage({ searchParams }: { searchParams: SearchParams }) {
  await requireRole(["ADMIN", "MANAGER", "STAFF"]);
  const locale = await getLocale();
  const t = getTranslations(locale);
  const params = await searchParams;

  const [customers, suppliers] = await Promise.all([
    getCustomersWithOutstanding(),
    getSuppliersWithPayable(),
  ]);

  const initialType: "customer" | "supplier" =
    params.type === "supplier" || (!params.type && params.supplierId) ? "supplier" : "customer";
  const rawPartyId = initialType === "customer" ? params.customerId : params.supplierId;
  const parsedPartyId = rawPartyId ? Number(rawPartyId) : NaN;
  const initialPartyId = Number.isInteger(parsedPartyId) ? parsedPartyId : undefined;

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.payments.recordPaymentTitle }]} />
      <PageHeader
        title={t.payments.recordPaymentTitle}
        description={t.payments.recordPaymentDescription}
        actions={
          <Link href="/dashboard" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <ArrowLeft className="h-4 w-4" /> {t.common.back}
          </Link>
        }
      />

      <Card>
        <RecordPaymentForm
          customers={customers}
          suppliers={suppliers}
          initialType={initialType}
          initialPartyId={initialPartyId}
          locale={locale}
        />
      </Card>
    </div>
  );
}
