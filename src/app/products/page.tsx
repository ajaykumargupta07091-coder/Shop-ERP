import { prisma } from "@/lib/prisma";
import { createProduct, deleteProduct } from "./actions";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { Package, Search, Pencil, Plus } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/input";
import Badge from "@/components/ui/badge";
import EmptyState from "@/components/ui/empty-state";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import Pagination from "@/components/ui/pagination";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";
import DeleteForm from "@/components/delete-form";
import ActionForm from "@/components/action-form";

type SearchParams = Promise<{ page?: string; q?: string }>;

export default async function ProductsPage({ searchParams }: { searchParams?: SearchParams }) {
  const user = await requireRole(["ADMIN", "MANAGER", "STAFF", "VIEWER"]);
  const canManage = ["ADMIN", "MANAGER"].includes(user.role);
  const locale = await getLocale();
  const t = getTranslations(locale );
  const params = searchParams ? await searchParams : {};
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const q = (params.q ?? "").trim();
  const pageSize = 25;

  const where = q
    ? {
        OR: [
          { name: { contains: q } },
          { sku: { contains: q } },
        ],
      }
    : undefined;

  const [products, total, categories, suppliers] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { name: "asc" },
      include: { category: true, supplier: true },
      take: pageSize,
      skip: (page - 1) * pageSize,
    }),
    prisma.product.count({ where }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));


  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.products }]} />
      <PageHeader
        title={t.nav.products}
        description=""
        actions={
          canManage ? (
            <Link href="#add-product" className={buttonVariants({ size: "sm" })}>
              <Plus className="h-4 w-4" /> {t.products.new}
            </Link>
          ) : undefined
        }
      />

      {/* Search */}
      <form method="get" className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-subtle" />
          <input
            name="q"
            defaultValue={q}
            placeholder={t.common.search}
            className="w-full rounded-md border border-border bg-surface py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-foreground-subtle focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </div>
        <button type="submit" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          {t.common.search}
        </button>
      </form>

      {/* Add product form */}
      {canManage && (
      <Card id="add-product">
        <h3 className="mb-3 text-base font-semibold text-foreground">{t.products.new}</h3>
        <ActionForm action={createProduct} locale={locale} className="grid gap-3 md:grid-cols-3">
          <Input name="sku" placeholder="SKU" required />
          <Input name="name" placeholder="Product name" required />
          <Input name="unit" placeholder="Unit (piece, kg)" />
          <Select name="categoryId" defaultValue="">
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
          <Select name="supplierId" defaultValue="">
            <option value="">No supplier</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
          <Input name="costPrice" type="number" step="0.01" placeholder="Cost price" />
          <Input name="sellingPrice" type="number" step="0.01" placeholder="Selling price" />
          <Input name="stock" type="number" placeholder="Stock" />
          <Input name="minStock" type="number" placeholder="Min stock" />
          <div className="md:col-span-3">
            <button type="submit" className={buttonVariants({ size: "sm" })}>{t.common.create}</button>
          </div>
        </ActionForm>
      </Card>
      )}

      {/* Table */}
      <Card padding="none">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface-muted">
              <tr>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.products.sku}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.common.name}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.products.category}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.products.supplier}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.products.costPrice}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.products.sellingPrice}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle">{t.products.stock}</th>
                <th className="px-4 py-3 font-medium text-foreground-subtle text-right">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-t border-border hover:bg-surface-muted/50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3">{p.category?.name ?? "-"}</td>
                  <td className="px-4 py-3">{p.supplier?.name ?? "-"}</td>
                  <td className="px-4 py-3">{p.costPrice.toFixed(2)}</td>
                  <td className="px-4 py-3">{p.sellingPrice.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    {p.stock <= p.minStock ? (
                      <Badge variant="warning">{p.stock}</Badge>
                    ) : (
                      <span>{p.stock}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {canManage && (
                      <div className="flex flex-wrap items-center justify-end gap-3">
                        <Link
                          href={`/products/${p.id}/edit`}
                          className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                        >
                          <Pencil className="h-4 w-4" /> {t.common.edit}
                        </Link>
                        <DeleteForm action={deleteProduct} id={p.id} confirmMessage="Delete this product?" label={t.common.delete} locale={locale} />
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={8}>
                    <EmptyState icon={<Package className="h-8 w-8" />} title={t.common.noData} description="" />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Pagination page={page} totalPages={totalPages} total={total} basePath="/products" params={{ q }} />
    </div>
  );
}
