import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { createCategoryAction, deleteCategoryAction } from "./actions";
import Link from "next/link";
import { FolderTree, Plus, Pencil } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import DeleteForm from "@/components/delete-form";
import ActionForm from "@/components/action-form";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";

export default async function CategoriesPage() {
  const user = await requireRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  const canManage = ["ADMIN", "MANAGER"].includes(user.role);
  const locale = await getLocale();
  const t = getTranslations(locale);

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.categories }]} />
      <PageHeader
        title={t.nav.categories}
        description=""
        actions={
          canManage ? (
            <Link href="#add-category" className={buttonVariants({ size: "sm" })}>
              <Plus className="h-4 w-4" /> {t.common.create}
            </Link>
          ) : undefined
        }
      />

      {canManage && (
        <Card id="add-category">
          <h3 className="mb-3 text-base font-semibold text-foreground">New Category</h3>
          <ActionForm action={createCategoryAction} locale={locale} className="flex flex-wrap gap-3">
            <Input name="name" placeholder="Category name" required className="max-w-sm" />
            <button type="submit" className={buttonVariants({ size: "sm" })}>
              {t.common.create}
            </button>
          </ActionForm>
        </Card>
      )}

      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.name}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.nav.products}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id} className="border-t border-border hover:bg-surface-muted/50 transition-colors">
                  <td className="px-4 py-3 font-medium">{c.name}</td>
                  <td className="px-4 py-3">
                    <Badge variant="muted">{c._count.products}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {canManage && (
                      <div className="flex flex-wrap items-center justify-end gap-3">
                        <Link
                          href={`/categories/${c.id}/edit`}
                          className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                        >
                          <Pencil className="h-4 w-4" /> {t.common.edit}
                        </Link>
                        <DeleteForm action={deleteCategoryAction} id={c.id} confirmMessage="Delete this category?" label={t.common.delete} locale={locale} />
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {categories.length === 0 && (
                <tr>
                  <td colSpan={3}>
                    <EmptyState icon={<FolderTree className="h-8 w-8" />} title={t.common.noData} description="" />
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
