"use client";

import { useState, useTransition } from "react";
import { createSaleReturnAction } from "@/app/sales/actions";
import { useToast } from "@/components/ui/toast";
import Button from "@/components/ui/button";
import Card from "@/components/ui/card";
import { getTranslations } from "@/i18n";
import type { Locale } from "@/i18n/config";

type Item = {
  productId: number;
  productName: string;
  sku: string;
  quantity: number;
  price: number;
};

type Row = {
  productId: number;
  quantity: number;
  condition: "RESELLABLE" | "DAMAGED";
};

export default function SaleReturnForm({
  saleId,
  items,
  locale = "en",
}: {
  saleId: number;
  items: Item[];
  locale?: Locale;
}) {
  const t = getTranslations(locale);
  const [rows, setRows] = useState<Row[]>(
    items.map((item) => ({ productId: item.productId, quantity: 0, condition: "RESELLABLE" }))
  );
  const [reason, setReason] = useState("");
  const [refundAmount, setRefundAmount] = useState(0);
  const [creditAmount, setCreditAmount] = useState(0);
  const [refundMethod, setRefundMethod] = useState("CASH");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function updateRow(index: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const selectedItems = rows
      .filter((row) => row.quantity > 0)
      .map((row) => ({ productId: row.productId, quantity: row.quantity, condition: row.condition }));

    if (selectedItems.length === 0) {
      setError(t.sales.selectReturnItem);
      return;
    }

    const formData = new FormData();
    formData.set("saleId", String(saleId));
    formData.set("reason", reason);
    formData.set("refundAmount", String(refundAmount));
    formData.set("creditAmount", String(creditAmount));
    formData.set("refundMethod", refundMethod);
    formData.set("items", JSON.stringify(selectedItems));

    startTransition(async () => {
      try {
        const result = await createSaleReturnAction(formData);
        if (result && typeof result === "object" && "error" in result && result.error) {
          setError(result.error);
          toast.error(result.error);
        } else {
          toast.success(t.toasts.returnCreated);
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : t.toasts.createReturnFailed;
        setError(msg);
        toast.error(msg);
      }
    });
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-4">
        <h3 className="text-base font-semibold text-foreground">{t.sales.createReturn ?? "Create Return"}</h3>

        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={item.productId} className="grid gap-2 rounded-md border border-border p-3 md:grid-cols-4">
              <div className="md:col-span-2 text-sm">
                <div className="font-medium">{item.productName}</div>
                <div className="text-foreground-subtle">{item.sku} · {t.sales.qty} {item.quantity}</div>
              </div>
              <input
                type="number"
                min={0}
                max={item.quantity}
                value={rows[index]?.quantity ?? 0}
                onChange={(e) => updateRow(index, { quantity: Number(e.target.value) })}
                className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground"
              />
              <select
                value={rows[index]?.condition ?? "RESELLABLE"}
                onChange={(e) => updateRow(index, { condition: e.target.value as "RESELLABLE" | "DAMAGED" })}
                className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground"
              >
                <option value="RESELLABLE">{t.sales.resellable ?? "Resellable"}</option>
                <option value="DAMAGED">{t.sales.damaged ?? "Damaged"}</option>
              </select>
            </div>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-foreground">{t.sales.returnReason ?? "Return reason"}</label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-foreground">{t.sales.refundMethod ?? "Refund method"}</label>
            <select
              value={refundMethod}
              onChange={(e) => setRefundMethod(e.target.value)}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground"
            >
              <option value="CASH">{t.payments.cash}</option>
              <option value="UPI">{t.payments.upi}</option>
              <option value="BANK_TRANSFER">{t.payments.bankTransfer}</option>
              <option value="CHEQUE">{t.payments.cheque}</option>
              <option value="OTHER">{t.payments.other}</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-foreground">{t.sales.refundAmount ?? "Refund amount"}</label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={refundAmount}
              onChange={(e) => setRefundAmount(Number(e.target.value))}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-foreground">{t.sales.creditAmount ?? "Credit amount"}</label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={creditAmount}
              onChange={(e) => setCreditAmount(Number(e.target.value))}
              className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">{error}</div>
        )}

        <Button type="submit" disabled={isPending}>{isPending ? t.common.loading : (t.sales.createReturn ?? "Create Return")}</Button>
      </form>
    </Card>
  );
}
