"use client";

import { useEffect, useState, useActionState } from "react";
import { useToast } from "@/components/ui/toast";
import Button from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { createRecordPaymentAction } from "@/app/payments/actions";
import { getTranslations } from "@/i18n";
import type { Locale } from "@/i18n/config";

export type CustomerOption = { id: number; name: string; phone: string | null; outstanding: number };
export type SupplierOption = { id: number; name: string; phone: string | null; payable: number };

const METHODS = (t: ReturnType<typeof getTranslations>) => [
  { value: "CASH", label: t.payments.cash },
  { value: "UPI", label: t.payments.upi },
  { value: "BANK_TRANSFER", label: t.payments.bankTransfer },
  { value: "CHEQUE", label: t.payments.cheque },
  { value: "OTHER", label: t.payments.other },
];

export default function RecordPaymentForm({
  customers,
  suppliers,
  initialType = "customer",
  initialPartyId,
  locale = "en",
}: {
  customers: CustomerOption[];
  suppliers: SupplierOption[];
  initialType?: "customer" | "supplier";
  initialPartyId?: number;
  locale?: Locale;
}) {
  const t = getTranslations(locale);
  const methods = METHODS(t);
  const [partyType, setPartyType] = useState<"customer" | "supplier">(initialType);
  const [partyId, setPartyId] = useState(() => {
    if (initialPartyId == null) return "";
    const exists =
      initialType === "customer"
        ? customers.some((c) => c.id === initialPartyId)
        : suppliers.some((s) => s.id === initialPartyId);
    return exists ? String(initialPartyId) : "";
  });
  const [state, formAction, pending] = useActionState(createRecordPaymentAction, null);
  const toast = useToast();

  useEffect(() => {
    if (state && typeof state === "object" && "error" in state && (state as { error?: string }).error) {
      toast.error((state as { error: string }).error);
    }
  }, [state, toast]);

  const selectedCustomer = customers.find((c) => String(c.id) === partyId);
  const selectedSupplier = suppliers.find((s) => String(s.id) === partyId);
  const selectedBalance =
    partyType === "customer" ? selectedCustomer?.outstanding : selectedSupplier?.payable;
  const partyListEmpty =
    partyType === "customer" ? customers.length === 0 : suppliers.length === 0;

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="partyType" value={partyType} />

      {state && typeof state === "object" && "error" in state && (state as { error?: string }).error && (
        <div role="alert" className="rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
          {(state as { error: string }).error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="payment-type" className="block text-sm font-medium text-foreground">
            {t.payments.paymentType}
          </label>
          <Select
            id="payment-type"
            value={partyType}
            onChange={(e) => {
              setPartyType(e.target.value === "supplier" ? "supplier" : "customer");
              setPartyId("");
            }}
          >
            <option value="customer">{t.payments.customer}</option>
            <option value="supplier">{t.payments.supplier}</option>
          </Select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="payment-party" className="block text-sm font-medium text-foreground">
            {partyType === "customer" ? t.payments.customer : t.payments.supplier}
          </label>
          <Select
            key={partyType}
            id="payment-party"
            name={partyType === "customer" ? "customerId" : "supplierId"}
            value={partyId}
            onChange={(e) => setPartyId(e.target.value)}
            required
          >
            <option value="">
              {partyType === "customer" ? t.payments.selectCustomer : t.payments.selectSupplier}
            </option>
            {partyType === "customer"
              ? customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.phone ? ` (${c.phone})` : ""}
                  </option>
                ))
              : suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                    {s.phone ? ` (${s.phone})` : ""}
                  </option>
                ))}
          </Select>
          {partyListEmpty && (
            <p className="text-xs text-foreground-subtle">
              {partyType === "customer" ? t.payments.noCustomers : t.payments.noSuppliers}
            </p>
          )}
        </div>

        {selectedBalance !== undefined && (
          <div className="rounded-lg border border-border bg-surface-muted px-3 py-2 text-sm sm:col-span-2">
            <span className="text-foreground-subtle">
              {partyType === "customer" ? t.payments.outstandingBalance : t.payments.payableBalance}:{" "}
            </span>
            <span className="font-semibold text-foreground">{selectedBalance.toFixed(2)}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="payment-amount" className="block text-sm font-medium text-foreground">
            {t.payments.amount}
          </label>
          <Input id="payment-amount" name="amount" type="number" step="0.01" min="0.01" required placeholder="0.00" />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="payment-method" className="block text-sm font-medium text-foreground">
            {t.payments.method}
          </label>
          <Select id="payment-method" name="method" defaultValue="CASH">
            {methods.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </Select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="payment-reference" className="block text-sm font-medium text-foreground">
            {t.common.reference}
          </label>
          <Input id="payment-reference" name="reference" placeholder={t.payments.referencePlaceholder} />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="payment-notes" className="block text-sm font-medium text-foreground">
            {t.common.notes}
          </label>
          <Input id="payment-notes" name="notes" placeholder={t.common.notes} />
        </div>
      </div>

      <div className="flex justify-end border-t border-border pt-4">
        <Button type="submit" disabled={pending}>
          {pending ? t.common.loading : t.payments.recordPayment}
        </Button>
      </div>
    </form>
  );
}
