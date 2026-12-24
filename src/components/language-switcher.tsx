"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLanguageAction } from "@/app/i18n/actions";
import { isLocale, type Locale } from "@/i18n/config";

export default function LanguageSwitcher({ current }: { current: Locale }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const value = e.target.value;
    if (!isLocale(value)) return;
    startTransition(async () => {
      await setLanguageAction(value);
      router.refresh();
    });
  }

  return (
    <select
      value={current}
      onChange={onChange}
      disabled={isPending}
      className="h-8 rounded-md border border-border bg-surface px-2 text-xs text-foreground"
      aria-label="Language"
    >
      <option value="en">English</option>
      <option value="hi">हिंदी</option>
    </select>
  );
}