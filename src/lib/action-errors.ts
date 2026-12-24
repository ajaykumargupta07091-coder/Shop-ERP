import { getLocale } from "@/i18n/server";
import type { Locale } from "@/i18n/config";
import { localizeMessage } from "@/i18n/localize";
import { ValidationError, permissionMessage } from "./errors";

export async function actionErrorMessage(e: unknown, forbidden: string): Promise<string | null> {
  const permission = permissionMessage(e, forbidden);
  let message: string | null = null;
  if (permission) message = permission;
  else if (e instanceof ValidationError) message = e.message;
  if (!message) return null;

  // Locale lookup must never turn an expected permission or validation error
  // into an unhandled server error.
  let locale: Locale = "en";
  try {
    locale = await getLocale();
  } catch {
    locale = "en";
  }
  try {
    return localizeMessage(locale, message);
  } catch {
    return message;
  }
}

export async function translateActionMessage(message: string): Promise<string> {
  const locale = await getLocale();
  return localizeMessage(locale, message);
}
