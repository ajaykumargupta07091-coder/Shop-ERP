import { getLocale } from "@/i18n/server";
import { localizeMessage } from "@/i18n/localize";
import { ValidationError, permissionMessage } from "./errors";

export async function actionErrorMessage(e: unknown, forbidden: string): Promise<string | null> {
  const permission = permissionMessage(e, forbidden);
  let message: string | null = null;
  if (permission) message = permission;
  else if (e instanceof ValidationError) message = e.message;
  if (!message) return null;

  const locale = await getLocale();
  return localizeMessage(locale, message);
}

export async function translateActionMessage(message: string): Promise<string> {
  const locale = await getLocale();
  return localizeMessage(locale, message);
}
