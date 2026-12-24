import { prisma } from "./prisma";
import { ValidationError } from "./errors";

export type ShopSettingsInput = {
  shopName: string;
  address?: string | null;
  phone?: string | null;
  gstNumber?: string | null;
  invoicePrefix: string;
};

export type ShopSettings = {
  shopName: string;
  address: string | null;
  phone: string | null;
  gstNumber: string | null;
  invoicePrefix: string;
};

const DEFAULTS: ShopSettings = {
  shopName: "Gupta Hardware",
  address: null,
  phone: null,
  gstNumber: null,
  invoicePrefix: "INV-",
};

function validateSettings(input: ShopSettingsInput): ShopSettings {
  const shopName = input.shopName.trim();
  if (!shopName) throw new ValidationError("Shop name is required.");

  const invoicePrefix = input.invoicePrefix.trim();
  if (!invoicePrefix) throw new ValidationError("Invoice prefix is required.");

  return {
    shopName,
    address: input.address?.trim() || null,
    phone: input.phone?.trim() || null,
    gstNumber: input.gstNumber?.trim() || null,
    invoicePrefix,
  };
}

export async function getShopSettings(): Promise<ShopSettings> {
  const row = await prisma.shopSetting.findUnique({ where: { id: 1 } });
  if (!row) return DEFAULTS;
  return {
    shopName: row.shopName,
    address: row.address,
    phone: row.phone,
    gstNumber: row.gstNumber,
    invoicePrefix: row.invoicePrefix,
  };
}

export async function updateShopSettings(input: ShopSettingsInput): Promise<ShopSettings> {
  const data = validateSettings(input);
  const row = await prisma.shopSetting.upsert({
    where: { id: 1 },
    update: data,
    create: { id: 1, ...data },
  });
  return {
    shopName: row.shopName,
    address: row.address,
    phone: row.phone,
    gstNumber: row.gstNumber,
    invoicePrefix: row.invoicePrefix,
  };
}
