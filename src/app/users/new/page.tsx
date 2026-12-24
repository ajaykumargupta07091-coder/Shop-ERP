import { requireRole } from "@/lib/auth";
import { createUserAction } from "../actions";
import { UserPlus } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import Button from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/input";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import ActionForm from "@/components/action-form";

export default async function NewUserPage() {
  await requireRole(["ADMIN"]);
  const locale = await getLocale();

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Users", href: "/users" }, { label: "New User" }]} />
      <PageHeader title="New User" description="Create a new user account." />
      <Card>
        <ActionForm action={createUserAction} locale={locale} className="grid gap-4 md:grid-cols-2">
          <Input name="name" placeholder="Full name" required />
          <Input name="email" type="email" placeholder="Email address" required />
          <Input name="password" type="password" placeholder="Password (min 8 chars)" required />
          <Select name="role" defaultValue="VIEWER">
            <option value="VIEWER">Viewer</option>
            <option value="STAFF">Staff</option>
            <option value="MANAGER">Manager</option>
            <option value="ADMIN">Admin</option>
          </Select>
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="checkbox" name="isActive" defaultChecked className="rounded border-border" />
            Active account
          </label>
          <div className="md:col-span-2">
            <Button type="submit"><UserPlus className="h-4 w-4" /> Create User</Button>
          </div>
        </ActionForm>
      </Card>
    </div>
  );
}