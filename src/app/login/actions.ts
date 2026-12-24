"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createSession, destroySession, getCurrentUser } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { isLocked, recordFailure, recordSuccess, failureCount } from "@/lib/rate-limit";
import { getLocale } from "@/i18n/server";
import { localizeMessage } from "@/i18n/localize";

export async function loginAction(_prevState: unknown, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const locale = await getLocale();

  const headerStore = await headers();
  const ip =
    headerStore.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerStore.get("x-real-ip") ||
    "unknown";
  const key = `${email}:${ip}`;

  const lock = isLocked(key);
  if (lock.locked) {
    return { error: localizeMessage(locale, `Too many attempts. Try again in ${lock.retryAfterSeconds} seconds.`) };
  }

  const count = failureCount(key);
  if (count > 0) {
    await new Promise((resolve) => setTimeout(resolve, Math.min(count * 1000, 5000)));
  }

  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !user.isActive) {
    recordFailure(key);
    return { error: localizeMessage(locale, "Invalid email or password.") };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    recordFailure(key);
    return { error: localizeMessage(locale, "Invalid email or password.") };
  }

  recordSuccess(key);
  await createSession(user.id);
  await logAudit({ userId: user.id, action: "LOGIN", entity: "User", entityId: user.id });
  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  cookieStore.set("locale", user.language ?? "en", { path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect("/dashboard");
}

export async function logoutAction() {
  const user = await getCurrentUser();
  await logAudit({ userId: user?.id ?? null, action: "LOGOUT", entity: "User", entityId: user?.id ?? null });
  await destroySession();
  redirect("/login");
}
