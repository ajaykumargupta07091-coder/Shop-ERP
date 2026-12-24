import LoginForm from "@/components/login-form";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";

export default async function LoginPage() {
  const locale = await getLocale();
  const t = getTranslations(locale);
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary-soft via-background to-secondary-soft p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-2xl font-bold text-white shadow-md">
            G
          </div>
          <h1 className="text-2xl font-bold text-foreground">{t.common.appName}</h1>
          <p className="mt-1 text-sm text-foreground-subtle">{t.common.tagline}</p>
        </div>
        <div className="ui-card p-6 sm:p-8">
          <h2 className="mb-1 text-xl font-semibold text-foreground">{t.auth.signIn}</h2>
          <p className="mb-6 text-sm text-foreground-subtle">{t.auth.welcomeBack}</p>
          <LoginForm locale={locale} />
        </div>
        <p className="mt-6 text-center text-xs text-foreground-subtle">
          {t.auth.accessProvided}
        </p>
      </div>
    </div>
  );
}