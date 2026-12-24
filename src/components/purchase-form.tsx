"use client";

import { useState, useTransition } from "react";
import { createPurchase } from "@/app/purchases/actions";
import { useToast } from "@/components/ui/toast";
import { Select } from "@/components/ui/input";
import Button from "@/components/ui/button";
import Card from "@/components/ui/card";
import { getTranslations } from "@/i18n";
import type { Locale } from "@/i18n/config";

type Supplier = { id: number; name: string };
type Product = { id: number; name: string; sku: string; costPrice: number };

type Item = {
  productId: number;
  quantity: number;
  costPrice: number;
};

export default function PurchaseForm({
  suppliers,
  products,
  locale = "en",
}: {
  suppliers: Supplier[];
  products: Product[];
  locale?: Locale;
}) {
  const t = getTranslations(locale);
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id ?? 0);
  const [items, setItems] = useState<Item[]>([
    { productId: products[0]?.id ?? 0, quantity: 1, costPrice: products[0]?.costPrice ?? 0 },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function updateItem(index: number, patch: Partial<Item>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addItem() {
    const product = products[0];
    setItems((prev) => [
      ...prev,
      { productId: product?.id ?? 0, quantity: 1, costPrice: product?.costPrice ?? 0 },
    ]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  const total = items.reduce((sum, item) => sum + item.quantity * item.costPrice, 0);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.set("supplierId", String(supplierId));
    formData.set("items", JSON.stringify(items));

    startTransition(async () => {
      try {
        toast.info(t.toasts.creatingPurchase);
        const result = await createPurchase(formData);
        if (result && typeof result === "object" && "error" in result && result.error) {
          setError(result.error);
          toast.error(result.error);
        }
      } catch (e) {
        if (e && typeof e === "object" && "digest" in e && String((e as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")) {
          throw e;
        }
        const msg = e instanceof Error ? e.message : t.toasts.createPurchaseFailed;
        setError(msg);
        toast.error(msg);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <label className="mb-1.5 block text-sm font-medium text-foreground">Supplier</label>
        <Select
          value={supplierId}
          onChange={(e) => setSupplierId(Number(e.target.value))}
        >
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </Select>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">Products</h2>
          <Button type="button" variant="outline" size="sm" onClick={addItem}>+ Add row</Button>
        </div>

        <div className="space-y-3">
          {items.map((item, index) => {
            return (
              <div key={index} className="grid gap-2 rounded-md border border-border p-3 md:grid-cols-4">
                <Select
                  value={item.productId}
                  onChange={(e) => {
                    const productId = Number(e.target.value);
                    const prod = products.find((p) => p.id === productId);
                    updateItem(index, { productId, costPrice: prod?.costPrice ?? item.costPrice });
                  }}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>
                  ))}
                </Select>
                <input
                  type="number"
                  min={1}
                  value={item.quantity}
                  onChange={(e) => updateItem(index, { quantity: Number(e.target.value) })}
                  placeholder="Qty"
                  className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={item.costPrice}
                  onChange={(e) => updateItem(index, { costPrice: Number(e.target.value) })}
                  placeholder="Unit cost"
                  className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">{(item.quantity * item.costPrice).toFixed(2)}</span>
                  <button type="button" onClick={() => removeItem(index)} className="text-sm text-danger hover:underline">
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
          <span className="text-sm text-foreground-subtle">{items.length} item(s)</span>
          <span className="text-lg font-bold text-foreground">Total: {total.toFixed(2)}</span>
        </div>
      </Card>

      {error && (
        <div className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </div>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={isPending || items.length === 0}>
          {isPending ? "Saving..." : "Create Purchase"}
        </Button>
      </div>
    </form>
  );
}