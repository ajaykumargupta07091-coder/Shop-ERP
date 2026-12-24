import { en } from "./translations/en";
import { hi } from "./translations/hi";
import type { Locale } from "./config";
import { defaultLocale } from "./config";

export type Translations = typeof en;

const dictionaries: Record<Locale, Translations> = { en, hi };

export function getTranslations(locale: string | Locale): Translations {
  const loc = locale === "hi" ? "hi" : "en";
  return dictionaries[loc as Locale] ?? dictionaries[defaultLocale];
}

export function t(locale: Locale, ...keys: string[]): string {
  let node: unknown = getTranslations(locale);
  for (const key of keys) {
    if (node && typeof node === "object" && key in (node as Record<string, unknown>)) {
      node = (node as Record<string, unknown>)[key];
    } else {
      // fallback to English
      let fb: unknown = dictionaries[defaultLocale];
      for (const k of keys) {
        if (fb && typeof fb === "object" && k in (fb as Record<string, unknown>)) {
          fb = (fb as Record<string, unknown>)[k];
        } else {
          return keys.join(".");
        }
      }
      return typeof fb === "string" ? fb : keys.join(".");
    }
  }
  return typeof node === "string" ? node : keys.join(".");
}

// Helper to get nested value by dot path
export function translate(locale: Locale, path: string): string {
  const keys = path.split(".");
  return t(locale, ...keys);
}