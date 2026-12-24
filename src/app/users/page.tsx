import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Users, Plus, Pencil } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";
import DeleteForm from "@/components/delete-form";
import { deleteUserAction } from "./actions";

export default async function UsersPage() {
  await requireRole(["ADMIN"]);
  const locale = await getLocale();
  const t = getTranslations(locale );

  const users = await prisma.user.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.users }]} />
      <PageHeader
        title={t.nav.users}
        description=""
        actions={
          <Link href="/users/new" className={buttonVariants({ size: "sm" })}>
            <Plus className="h-4 w-4" /> {t.users.new}
          </Link>
        }
      />

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.name}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.email}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.status}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.status}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-border hover:bg-surface-muted/50 transition-colors">
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3">
                    <Badge variant={u.role === "ADMIN" ? "primary" : "muted"}>{u.role}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={u.isActive ? "success" : "danger"}>{u.isActive ? t.common.yes : t.common.no}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3">
                      <Link href={`/users/${u.id}/edit`} className="inline-flex items-center gap-1 text-primary hover:underline text-sm">
                        <Pencil className="h-4 w-4" /> {t.common.edit}
                      </Link>
                      <DeleteForm action={deleteUserAction} id={u.id} confirmMessage="Delete this user?" label={t.common.delete} />
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={5}>
                    <EmptyState icon={<Users className="h-8 w-8" />} title={t.common.noData} description="" actionLabel={t.users.new} actionHref="/users/new" />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}