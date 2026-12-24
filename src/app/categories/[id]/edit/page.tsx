import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { updateCategoryAction } from "../../actions";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";
import ActionForm from "@/components/action-form";

type Props = { params: Promise<{ id: string }> };

export default async function EditCategoryPage({ params }: Props) {
  await requireRole(["ADMIN", "MANAGER"]);
  const locale = await getLocale();
  const t = getTranslations(locale);
  const { id } = await params;
  const categoryId = Number(id);
  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) notFound();

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.categories, href: "/categories" }, { label: t.common.edit }]} />
      <PageHeader title={t.common.edit} description="" />
      <Card>
        <ActionForm action={updateCategoryAction} locale={locale} className="space-y-4 max-w-md">
          <input type="hidden" name="id" value={category.id} />
          <Input name="name" defaultValue={category.name} required />
          <button type="submit" className={buttonVariants({ size: "sm" })}>
            {t.common.save}
          </button>
        </ActionForm>
      </Card>
    </div>
  );
}
