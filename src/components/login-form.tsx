"use client";

import { useState, useEffect } from "react";
import { useActionState } from "react";
import { loginAction } from "@/app/login/actions";
import { useToast } from "@/components/ui/toast";
import { getTranslations } from "@/i18n";
import type { Locale } from "@/i18n/config";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import Button from "@/components/ui/button";

export default function LoginForm({ locale = "en" }: { locale?: Locale }) {
  const t = getTranslations(locale);
  const [state, formAction, pending] = useActionState(loginAction, null);
  const [showPassword, setShowPassword] = useState(false);
  const toast = useToast();
  useEffect(() => {
    if (state?.error) toast.error(state.error);
  }, [state, toast]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-foreground">{t.auth.email}</label>
        <Input
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder={t.auth.email}
          icon={<Mail className="h-4 w-4" />}
        />
      </div>
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-foreground">{t.auth.password}</label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foreground-subtle">
            <Lock className="h-4 w-4" />
          </span>
          <input
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            placeholder={t.auth.password}
            className="w-full rounded-md border border-border bg-surface px-3 py-2 pl-9 pr-10 text-sm text-foreground placeholder:text-foreground-subtle focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-foreground-subtle hover:text-foreground"
            aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {state?.error && (
        <div className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger">
          {state.error}
        </div>
      )}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? t.auth.signIn + "..." : t.auth.signIn}
      </Button>
    </form>
  );
}