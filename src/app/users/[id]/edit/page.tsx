import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateUserAction } from "../../actions";
import Link from "next/link";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import Button, { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/input";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import ActionForm from "@/components/action-form";

type Props = { params: Promise<{ id: string }> };

export default async function EditUserPage({ params }: Props) {
  await requireRole(["ADMIN"]);
  const locale = await getLocale();
  const { id } = await params;
  const user = await prisma.user.findUnique({ where: { id: Number(id) } });
  if (!user) notFound();

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Users", href: "/users" }, { label: user.name }]} />
      <PageHeader title="Edit User" description={user.email} />
      <Card>
        <ActionForm action={updateUserAction} locale={locale} className="grid gap-4 md:grid-cols-2">
          <input type="hidden" name="id" value={user.id} />
          <Input name="name" defaultValue={user.name} placeholder="Full name" required />
          <Input name="email" type="email" defaultValue={user.email} placeholder="Email address" required />
          <Select name="role" defaultValue={user.role}>
            <option value="VIEWER">Viewer</option>
            <option value="STAFF">Staff</option>
            <option value="MANAGER">Manager</option>
            <option value="ADMIN">Admin</option>
          </Select>
          <Input name="newPassword" type="password" placeholder="New password (optional)" />
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="checkbox" name="isActive" defaultChecked={user.isActive} className="rounded border-border" />
            Active account
          </label>
          <div className="md:col-span-2 flex gap-2">
            <Button type="submit">Save Changes</Button>
            <Link href="/users" className={buttonVariants({ variant: "outline" })}>
              Cancel
            </Link>
          </div>
        </ActionForm>
      </Card>
    </div>
  );
}