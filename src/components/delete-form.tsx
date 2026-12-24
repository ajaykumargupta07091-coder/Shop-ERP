"use client";

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import Button from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { getTranslations } from "@/i18n";
import type { Locale } from "@/i18n/config";

export default function DeleteForm({
  action,
  id,
  label,
  confirmMessage,
  locale = "en",
}: {
  action: (formData: FormData) => Promise<unknown> | unknown;
  id: number;
  label?: string;
  confirmMessage?: string;
  locale?: Locale;
}) {
  const t = getTranslations(locale);
  const displayLabel = label ?? t.common.delete;
  const displayConfirm = confirmMessage ?? t.common.confirm;
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  return (
    <form
      action={(formData) => {
        if (!confirm(displayConfirm)) return;
        setError(null);
        startTransition(async () => {
          try {
            const result = await action(formData);
            const resultError =
              result && typeof result === "object" && "error" in result
                ? (result as { error?: unknown }).error
                : undefined;
            if (typeof resultError === "string" && resultError) {
              setError(resultError);
              toast.error(resultError);
              return;
            }
            toast.success(t.toasts.deleted);
          } catch (e) {
            const msg = e instanceof Error ? e.message : t.toasts.deleteFailed;
            setError(msg);
            toast.error(msg);
          }
        });
      }}
      className="inline-flex items-center gap-2"
    >
      <input type="hidden" name="id" value={id} />
      <Button type="submit" variant="ghost" size="sm" disabled={isPending} className="text-danger hover:bg-danger-soft">
        <Trash2 className="h-4 w-4" /> {isPending ? t.common.loading : displayLabel}
      </Button>
      {error && <span className="text-sm text-danger">{error}</span>}
    </form>
  );
}