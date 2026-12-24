import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { updateProduct } from "../../actions";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import Button, { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/input";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import ActionForm from "@/components/action-form";

type Props = { params: Promise<{ id: string }> };

export default async function EditProductPage({ params }: Props) {
  await requireRole(["ADMIN", "MANAGER"]);
  const locale = await getLocale();
  const { id } = await params;
  const productId = Number(id);

  const [product, categories, suppliers] = await Promise.all([
    prisma.product.findUnique({ where: { id: productId } }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.supplier.findMany({ orderBy: { name: "asc" } }),
  ]);

  if (!product) notFound();

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Products", href: "/products" }, { label: "Edit Product" }]} />
      <PageHeader
        title="Edit Product"
        description={`Editing ${product.name}`}
        actions={
          <Link href="/products" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
        }
      />
      <Card>
        <ActionForm action={updateProduct} locale={locale} className="grid gap-4 md:grid-cols-3">
          <input type="hidden" name="id" value={product.id} />
          <Input name="sku" defaultValue={product.sku} placeholder="SKU" required />
          <Input name="name" defaultValue={product.name} placeholder="Product name" required />
          <Input name="unit" defaultValue={product.unit ?? ""} placeholder="Unit" />
          <Select name="categoryId" defaultValue={product.categoryId ?? ""}>
            <option value="">No category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </Select>
          <Select name="supplierId" defaultValue={product.supplierId ?? ""}>
            <option value="">No supplier</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
          <Input name="costPrice" type="number" step="0.01" defaultValue={product.costPrice} placeholder="Cost price" />
          <Input name="sellingPrice" type="number" step="0.01" defaultValue={product.sellingPrice} placeholder="Selling price" />
          <Input name="stock" type="number" defaultValue={product.stock} placeholder="Stock" />
          <Input name="minStock" type="number" defaultValue={product.minStock} placeholder="Min stock" />
          <div className="md:col-span-3">
            <Button type="submit">Save Changes</Button>
          </div>
        </ActionForm>
      </Card>
    </div>
  );
}