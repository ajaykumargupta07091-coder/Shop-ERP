import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { updateCustomerAction } from "../../actions";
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

export default async function EditCustomerPage({ params }: Props) {
  await requireRole(["ADMIN", "MANAGER", "STAFF"]);
  const locale = await getLocale();
  const { id } = await params;
  const customerId = Number(id);
  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) notFound();

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Customers", href: "/customers" }, { label: customer.name, href: `/customers/${customer.id}` }, { label: "Edit" }]} />
      <PageHeader title="Edit Customer" description={customer.name} />
      <Card>
        <ActionForm action={updateCustomerAction} locale={locale} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="id" value={customer.id} />
          <Input name="name" defaultValue={customer.name} placeholder="Full name" required />
          <Input name="phone" defaultValue={customer.phone ?? ""} placeholder="Phone number" />
          <Input name="email" type="email" defaultValue={customer.email ?? ""} placeholder="Email address" />
          <Input name="address" defaultValue={customer.address ?? ""} placeholder="Address" />
          <div className="md:col-span-2 flex gap-2">
            <Button type="submit">Save Changes</Button>
            <Link href={`/customers/${customer.id}`} className={buttonVariants({ variant: "outline" })}>
              Cancel
            </Link>
          </div>
        </ActionForm>
      </Card>
    </div>
  );
}