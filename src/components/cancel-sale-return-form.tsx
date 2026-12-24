"use client";

import { useState, useTransition } from "react";
import { cancelSaleReturnAction } from "@/app/sales/actions";
import { useToast } from "@/components/ui/toast";
import Button from "@/components/ui/button";
import { getTranslations } from "@/i18n";
import type { Locale } from "@/i18n/config";

export default function CancelSaleReturnForm({
  returnId,
  locale = "en",
}: {
  returnId: number;
  locale?: Locale;
}) {
  const t = getTranslations(locale);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!reason.trim()) {
      setError(t.errors.required);
      return;
    }
    const formData = new FormData();
    formData.set("id", String(returnId));
    formData.set("reason", reason.trim());

    startTransition(async () => {
      try {
        const result = await cancelSaleReturnAction(formData);
        if (result && typeof result === "object" && "error" in result && result.error) {
          setError(result.error);
          toast.error(result.error);
        } else {
          toast.success(t.toasts.returnCancelled);
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : t.toasts.cancelReturnFailed;
        setError(msg);
        toast.error(msg);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="inline-flex items-center gap-2">
      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={t.sales.cancellationReason ?? "Cancellation reason"}
        className="rounded-md border border-border bg-surface px-2 py-1 text-sm text-foreground"
      />
      <Button type="submit" variant="ghost" size="sm" disabled={isPending} className="text-danger hover:bg-danger-soft">
        {isPending ? t.common.loading : (t.sales.cancelReturn ?? "Cancel Return")}
      </Button>
      {error && <span className="text-sm text-danger">{error}</span>}
    </form>
  );
}
