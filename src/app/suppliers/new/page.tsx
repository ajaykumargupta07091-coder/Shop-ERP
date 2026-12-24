import { createSupplierAction } from "../actions";
import { requireRole } from "@/lib/auth";
import { Truck } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import Button from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import ActionForm from "@/components/action-form";

export default async function NewSupplierPage() {
  await requireRole(["ADMIN", "MANAGER"]);
  const locale = await getLocale();
  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Suppliers", href: "/suppliers" }, { label: "New Supplier" }]} />
      <PageHeader title="New Supplier" description="Add a new supplier to your records." />
      <Card>
        <ActionForm action={createSupplierAction} locale={locale} className="grid gap-4 md:grid-cols-2">
          <Input name="name" placeholder="Supplier name" required />
          <Input name="phone" placeholder="Phone number" />
          <Input name="email" type="email" placeholder="Email address" />
          <Input name="address" placeholder="Address" />
          <div className="md:col-span-2">
            <Button type="submit"><Truck className="h-4 w-4" /> Create Supplier</Button>
          </div>
        </ActionForm>
      </Card>
    </div>
  );
}