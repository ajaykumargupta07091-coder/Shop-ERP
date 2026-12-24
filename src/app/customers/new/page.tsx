import { createCustomerAction } from "../actions";
import { requireRole } from "@/lib/auth";
import Link from "next/link";
import { ArrowLeft, UserPlus } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import Button, { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import ActionForm from "@/components/action-form";

export default async function NewCustomerPage() {
  await requireRole(["ADMIN", "MANAGER", "STAFF"]);
  const locale = await getLocale();
  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Customers", href: "/customers" }, { label: "New Customer" }]} />
      <PageHeader
        title="New Customer"
        description="Add a new customer to your records."
        actions={
          <Link href="/customers" className={buttonVariants({ variant: "outline", size: "sm" })}>
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
        }
      />
      <Card>
        <ActionForm action={createCustomerAction} locale={locale} className="grid gap-4 md:grid-cols-2">
          <Input name="name" placeholder="Full name" required />
          <Input name="phone" placeholder="Phone number" />
          <Input name="email" type="email" placeholder="Email address" />
          <Input name="address" placeholder="Address" />
          <div className="md:col-span-2">
            <Button type="submit"><UserPlus className="h-4 w-4" /> Create Customer</Button>
          </div>
        </ActionForm>
      </Card>
    </div>
  );
}