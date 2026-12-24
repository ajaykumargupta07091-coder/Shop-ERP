import { requireRole } from "@/lib/auth";
import { getShopSettings } from "@/lib/settings";
import { updateShopSettingsAction } from "./actions";
import PageHeader from "@/components/ui/page-header";
import Card from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { buttonVariants } from "@/components/ui/button";
import Breadcrumbs from "@/components/ui/breadcrumbs";
import { getLocale } from "@/i18n/server";
import { getTranslations } from "@/i18n";
import ActionForm from "@/components/action-form";

export default async function SettingsPage() {
  await requireRole(["ADMIN"]);
  const locale = await getLocale();
  const t = getTranslations(locale);
  const settings = await getShopSettings();

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: t.nav.settings }]} />
      <PageHeader title={t.nav.settings} description="" />
      <Card>
        <ActionForm action={updateShopSettingsAction} locale={locale} className="space-y-4 max-w-lg">
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">Shop name</label>
            <Input name="shopName" defaultValue={settings.shopName} required />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">Address</label>
            <Input name="address" defaultValue={settings.address ?? ""} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">Phone</label>
            <Input name="phone" defaultValue={settings.phone ?? ""} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">GST number</label>
            <Input name="gstNumber" defaultValue={settings.gstNumber ?? ""} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">Invoice prefix</label>
            <Input name="invoicePrefix" defaultValue={settings.invoicePrefix} required />
          </div>
          <button type="submit" className={buttonVariants({ size: "sm" })}>
            {t.common.save}
          </button>
        </ActionForm>
      </Card>
    </div>
  );
}
