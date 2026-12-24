"use client";

import { useState, useTransition } from "react";
import { createSale } from "@/app/sales/actions";
import { useToast } from "@/components/ui/toast";
import { Select } from "@/components/ui/input";
import Button from "@/components/ui/button";
import Card from "@/components/ui/card";
import { getTranslations } from "@/i18n";
import type { Locale } from "@/i18n/config";

type Customer = { id: number; name: string };
type Product = { id: number; name: string; sku: string; stock: number; sellingPrice: number };

type Item = {
  productId: number;
  quantity: number;
  price: number;
};

export default function SaleForm({
  customers,
  products,
  locale = "en",
}: {
  customers: Customer[];
  products: Product[];
  locale?: Locale;
}) {
  const t = getTranslations(locale);
  const [customerId, setCustomerId] = useState(customers[0]?.id ?? 0);
  const [discount, setDiscount] = useState(0);
  const [items, setItems] = useState<Item[]>([
    { productId: products[0]?.id ?? 0, quantity: 1, price: products[0]?.sellingPrice ?? 0 },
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
      { productId: product?.id ?? 0, quantity: 1, price: product?.sellingPrice ?? 0 },
    ]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const total = subtotal - discount;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.set("customerId", String(customerId));
    formData.set("discount", String(discount));
    formData.set("items", JSON.stringify(items));

    startTransition(async () => {
      try {
        toast.info(t.toasts.creatingSale);
        const result = await createSale(formData);
        if (result && typeof result === "object" && "error" in result && result.error) {
          setError(result.error);
          toast.error(result.error);
        }
      } catch (e) {
        if (e && typeof e === "object" && "digest" in e && String((e as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")) {
          throw e;
        }
        const msg = e instanceof Error ? e.message : t.toasts.createSaleFailed;
        setError(msg);
        toast.error(msg);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <label className="mb-1.5 block text-sm font-medium text-foreground">Customer</label>
        <Select
          value={customerId}
          onChange={(e) => setCustomerId(Number(e.target.value))}
        >
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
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
            const product = products.find((p) => p.id === item.productId);
            const overStock = product && item.quantity > product.stock;
            return (
              <div key={index} className="grid gap-2 rounded-md border border-border p-3 md:grid-cols-5">
                <Select
                  value={item.productId}
                  onChange={(e) => {
                    const productId = Number(e.target.value);
                    const p = products.find((prod) => prod.id === productId);
                    updateItem(index, { productId, price: p?.sellingPrice ?? item.price });
                  }}
                  className="md:col-span-2"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.sku} - {p.name} (stock: {p.stock})</option>
                  ))}
                </Select>
                <input
                  type="number"
                  min={1}
                  max={product?.stock ?? undefined}
                  value={item.quantity}
                  onChange={(e) => updateItem(index, { quantity: Number(e.target.value) })}
                  placeholder="Qty"
                  className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={item.price}
                  onChange={(e) => updateItem(index, { price: Number(e.target.value) })}
                  placeholder="Unit price"
                  className="rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />
                <div className="flex flex-col justify-center text-xs">
                  <span className="font-medium">{(item.quantity * item.price).toFixed(2)}</span>
                  <span className={overStock ? "text-danger" : "text-foreground-subtle"}>
                    stock {product?.stock ?? 0}{overStock ? " (low)" : ""}
                  </span>
                </div>
                <button type="button" onClick={() => removeItem(index)} className="md:col-span-5 text-left text-sm text-danger hover:underline">
                  Remove
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-end gap-2 border-t border-border pt-3">
          <label className="text-sm font-medium text-foreground">Discount</label>
          <input
            type="number"
            step="0.01"
            min={0}
            value={discount}
            onChange={(e) => setDiscount(Number(e.target.value))}
            className="w-32 rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-border pt-3">
          <span className="text-sm text-foreground-subtle">{items.length} item(s)</span>
          <span className="text-lg font-bold text-foreground">Total: {total.toFixed(2)}</span>
        </div>
      </Card>

      {error && (
        <div className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
          {error}
        </div>
      )}

      <Button type="submit" disabled={isPending || items.length === 0}>
        {isPending ? "Saving..." : "Create Sale"}
      </Button>
    </form>
  );
}