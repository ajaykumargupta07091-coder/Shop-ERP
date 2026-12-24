"use client";

import { useState, useTransition } from "react";
import { useToast } from "@/components/ui/toast";
import { getTranslations } from "@/i18n";
import type { Locale } from "@/i18n/config";

function isRedirectError(e: unknown) {
  if (!e || typeof e !== "object" || !("digest" in e)) return false;
  return String((e as { digest?: unknown }).digest ?? "").startsWith("NEXT_REDIRECT");
}

export default function ActionForm({
  action,
  children,
  className,
  locale = "en",
  successMessage,
}: {
  action: (formData: FormData) => Promise<unknown> | unknown;
  children: React.ReactNode;
  className?: string;
  locale?: Locale;
  successMessage?: string;
}) {
  const t = getTranslations(locale);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const toast = useToast();

  return (
    <form
      aria-busy={isPending}
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        const formData = new FormData(event.currentTarget);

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
            toast.success(successMessage ?? t.toasts.saved);
          } catch (e) {
            if (isRedirectError(e)) throw e;
            const msg = t.toasts.failed;
            setError(msg);
            toast.error(msg);
          }
        });
      }}
    >
      {children}
      {error && (
        <div
          role="alert"
          className="md:col-span-full rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger"
        >
          {error}
        </div>
      )}
    </form>
  );
}
