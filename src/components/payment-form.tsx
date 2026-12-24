"use client";

import { useActionState } from "react";
import { useToast } from "@/components/ui/toast";
import Button from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  createCustomerPaymentAction,
  createSupplierPaymentAction,
} from "@/app/payments/actions";
import { useEffect } from "react";
import { getTranslations } from "@/i18n";
import type { Locale } from "@/i18n/config";

const METHODS = (t: ReturnType<typeof getTranslations>) => [
  { value: "CASH", label: t.payments.cash },
  { value: "UPI", label: t.payments.upi },
  { value: "BANK_TRANSFER", label: t.payments.bankTransfer },
  { value: "CHEQUE", label: t.payments.cheque },
  { value: "OTHER", label: t.payments.other },
];

export default function PaymentForm({
  type,
  customerId,
  supplierId,
  saleId,
  purchaseId,
  maxAmount,
  locale = "en",
}: {
  type: "customer" | "supplier";
  customerId?: number;
  supplierId?: number;
  saleId?: number;
  purchaseId?: number;
  maxAmount?: number;
  locale?: Locale;
}) {
  const t = getTranslations(locale);
  const methods = METHODS(t);
  const action = type === "customer" ? createCustomerPaymentAction : createSupplierPaymentAction;
  const [state, formAction, pending] = useActionState(action, null);
  const toast = useToast();

  useEffect(() => {
    if (state && typeof state === "object" && "error" in state && (state as { error?: string }).error) {
      toast.error((state as { error: string }).error);
    }
  }, [state, toast]);

  return (
    <form action={formAction} className="space-y-4">
      {type === "customer" && customerId != null && <input type="hidden" name="customerId" value={customerId} />}
      {type === "supplier" && supplierId != null && <input type="hidden" name="supplierId" value={supplierId} />}
      {saleId != null && <input type="hidden" name="saleId" value={saleId} />}
      {purchaseId != null && <input type="hidden" name="purchaseId" value={purchaseId} />}

      {state && typeof state === "object" && "error" in state && (state as { error?: string }).error && (
        <div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
          {(state as { error: string }).error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-foreground">{t.payments.amount}</label>
          <Input name="amount" type="number" step="0.01" min="0.01" required placeholder="0.00" />
          {maxAmount != null && (
            <p className="text-xs text-foreground-subtle">{t.common.amount}: {maxAmount.toFixed(2)}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-foreground">{t.payments.method}</label>
          <select
            name="method"
            className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground"
            defaultValue="CASH"
          >
            {methods.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-foreground">{t.common.reference}</label>
          <Input name="reference" placeholder="Txn id / cheque no" />
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-foreground">{t.common.notes}</label>
          <Input name="notes" placeholder={t.common.notes} />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>{pending ? t.common.loading : t.sales.recordPayment}</Button>
      </div>
    </form>
  );
}