import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { updateSupplierAction } from "../../actions";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import Button, { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import ActionForm from "@/components/action-form";

type Props = { params: Promise<{ id: string }> };

export default async function EditSupplierPage({ params }: Props) {
  await requireRole(["ADMIN", "MANAGER"]);
  const locale = await getLocale();
  const { id } = await params;
  const supplierId = Number(id);
  const supplier = await prisma.supplier.findUnique({ where: { id: supplierId } });
  if (!supplier) notFound();

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Suppliers", href: "/suppliers" }, { label: supplier.name, href: `/suppliers/${supplier.id}` }, { label: "Edit" }]} />
      <PageHeader title="Edit Supplier" description={supplier.name} />
      <Card>
        <ActionForm action={updateSupplierAction} locale={locale} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="id" value={supplier.id} />
          <Input name="name" defaultValue={supplier.name} placeholder="Supplier name" required />
          <Input name="phone" defaultValue={supplier.phone ?? ""} placeholder="Phone number" />
          <Input name="email" type="email" defaultValue={supplier.email ?? ""} placeholder="Email address" />
          <Input name="address" defaultValue={supplier.address ?? ""} placeholder="Address" />
          <div className="md:col-span-2 flex gap-2">
            <Button type="submit">Save Changes</Button>
            <Link href={`/suppliers/${supplier.id}`} className={buttonVariants({ variant: "outline" })}>
              Cancel
            </Link>
          </div>
        </ActionForm>
      </Card>
    </div>
  );
}