"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { assertRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { isLocale } from "@/i18n/config";

export async function setLanguageAction(locale: string) {
  if (!isLocale(locale)) throw new Error("Invalid language.");
  const user = await assertRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  await prisma.user.update({ where: { id: user.id }, data: { language: locale } });
  const cookieStore = await cookies();
  cookieStore.set("locale", locale, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  revalidatePath("/", "layout");
}