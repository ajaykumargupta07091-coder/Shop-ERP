"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { assertRole, getCurrentUser } from "@/lib/auth";
import { hashPassword } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import { ValidationError, isNextControlFlowError } from "@/lib/errors";
import { actionErrorMessage } from "@/lib/action-errors";

export async function createUserAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    await assertRole(["ADMIN"]);

    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const password = String(formData.get("password") ?? "");
    const role = String(formData.get("role") ?? "VIEWER") as
      | "ADMIN"
      | "MANAGER"
      | "STAFF"
      | "VIEWER";
    const isActive = formData.get("isActive") === "on";

    if (!name) throw new ValidationError("Name is required.");
    if (!email) throw new ValidationError("Email is required.");
    if (password.length < 8) throw new ValidationError("Password must be at least 8 characters.");

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new ValidationError("A user with this email already exists.");

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, role, isActive },
    });

    const actor = await getCurrentUser();
    await logAudit({ userId: actor?.id ?? null, action: "CREATE", entity: "User", entityId: user.id, details: `role=${role}` });
    revalidatePath("/users");
    redirect(`/users/${user.id}/edit`);
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to manage users.");
    if (message) return { error: message };
    console.error("Failed to create user:", e);
    throw e;
  }
}

export async function updateUserAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    await assertRole(["ADMIN"]);

    const id = Number(formData.get("id"));
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const role = String(formData.get("role") ?? "VIEWER") as
      | "ADMIN"
      | "MANAGER"
      | "STAFF"
      | "VIEWER";
    const isActive = formData.get("isActive") === "on";
    const newPassword = String(formData.get("newPassword") ?? "");

    if (!name) throw new ValidationError("Name is required.");
    if (!email) throw new ValidationError("Email is required.");

    const existing = await prisma.user.findFirst({ where: { email, NOT: { id } } });
    if (existing) throw new ValidationError("A user with this email already exists.");

    const data: Record<string, unknown> = { name, email, role, isActive };
    if (newPassword) {
      if (newPassword.length < 8) throw new ValidationError("Password must be at least 8 characters.");
      data.passwordHash = await hashPassword(newPassword);
    }

    // Prevent removing the last active admin
    if (!isActive || role !== "ADMIN") {
      const target = await prisma.user.findUnique({ where: { id } });
      if (target?.role === "ADMIN" && target.isActive) {
        const activeAdmins = await prisma.user.count({
          where: { role: "ADMIN", isActive: true, NOT: { id } },
        });
        if (activeAdmins === 0) {
          throw new ValidationError("Cannot deactivate or demote the last active admin.");
        }
      }
    }

    await prisma.user.update({ where: { id }, data });
    const actor = await getCurrentUser();
    await logAudit({ userId: actor?.id ?? null, action: "UPDATE", entity: "User", entityId: id, details: `role=${role}, active=${isActive}` });
    revalidatePath("/users");
    redirect("/users");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to manage users.");
    if (message) return { error: message };
    console.error("Failed to update user:", e);
    throw e;
  }
}

export async function deleteUserAction(formData: FormData): Promise<{ error?: string } | void> {
  try {
    await assertRole(["ADMIN"]);

    const id = Number(formData.get("id"));
    const current = await getCurrentUser();
    if (current?.id === id) throw new ValidationError("You cannot delete your own account.");

    const target = await prisma.user.findUnique({ where: { id } });
    if (target?.role === "ADMIN" && target.isActive) {
      const activeAdmins = await prisma.user.count({
        where: { role: "ADMIN", isActive: true, NOT: { id } },
      });
      if (activeAdmins === 0) throw new ValidationError("Cannot delete the last active admin.");
    }

    await prisma.session.deleteMany({ where: { userId: id } });
    await prisma.user.delete({ where: { id } });
    const actor = await getCurrentUser();
    await logAudit({ userId: actor?.id ?? null, action: "DELETE", entity: "User", entityId: id });
    revalidatePath("/users");
    redirect("/users");
  } catch (e) {
    if (isNextControlFlowError(e)) throw e;
    const message = await actionErrorMessage(e, "You do not have permission to manage users.");
    if (message) return { error: message };
    console.error("Failed to delete user:", e);
    throw e;
  }
}