import { cookies } from "next/headers";
import { isLocale, defaultLocale, type Locale } from "./config";

export async function getLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const v = cookieStore.get("locale")?.value;
  if (isLocale(v)) return v;
  return defaultLocale;
}