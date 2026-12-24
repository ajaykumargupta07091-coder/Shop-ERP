import Badge from "@/components/ui/badge";
import { getTranslations } from "@/i18n";
import type { Locale } from "@/i18n/config";

export default function PaymentStatusBadge({ status, locale = "en" }: { status: string; locale?: Locale }) {
  const t = getTranslations(locale);
  if (status === "PAID") return <Badge variant="success">{t.payments.paid}</Badge>;
  if (status === "PARTIAL") return <Badge variant="warning">{t.payments.partial}</Badge>;
  return <Badge variant="danger">{t.payments.unpaid}</Badge>;
}