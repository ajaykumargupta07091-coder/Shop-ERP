import Database from "better-sqlite3";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const sqlitePath = process.env.SQLITE_DB_PATH || "prisma/dev.db";
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set.");

const sqlite = new Database(sqlitePath, { readonly: true });
const adapter = new PrismaPg(connectionString);
const prisma = new PrismaClient({ adapter });

function toDate(value) {
  if (value == null) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toBool(value) {
  if (value == null) return null;
  return Boolean(value);
}

function toNumber(value) {
  if (value == null) return null;
  return Number(value);
}

async function migrateTable(name, rows, create) {
  console.log(`Migrating ${name}: ${rows.length} rows`);
  for (const row of rows) {
    await create(row);
  }
}

async function main() {
  await prisma.$transaction(async (tx) => {
    const all = (table) => sqlite.prepare(`SELECT * FROM "${table}"`).all();

    await migrateTable("Category", all("Category"), async (r) => {
      await tx.category.create({
        data: {
          id: r.id,
          name: r.name,
          createdAt: toDate(r.createdAt),
          updatedAt: toDate(r.updatedAt),
        },
      });
    });

    await migrateTable("Supplier", all("Supplier"), async (r) => {
      await tx.supplier.create({
        data: {
          id: r.id,
          name: r.name,
          phone: r.phone ?? null,
          email: r.email ?? null,
          address: r.address ?? null,
          createdAt: toDate(r.createdAt),
          updatedAt: toDate(r.updatedAt),
        },
      });
    });

    await migrateTable("Customer", all("Customer"), async (r) => {
      await tx.customer.create({
        data: {
          id: r.id,
          name: r.name,
          phone: r.phone ?? null,
          email: r.email ?? null,
          address: r.address ?? null,
          createdAt: toDate(r.createdAt),
          updatedAt: toDate(r.updatedAt),
        },
      });
    });

    await migrateTable("Product", all("Product"), async (r) => {
      await tx.product.create({
        data: {
          id: r.id,
          sku: r.sku,
          name: r.name,
          description: r.description ?? null,
          categoryId: r.categoryId ?? null,
          supplierId: r.supplierId ?? null,
          unit: r.unit ?? null,
          costPrice: toNumber(r.costPrice) ?? 0,
          sellingPrice: toNumber(r.sellingPrice) ?? 0,
          stock: r.stock ?? 0,
          minStock: r.minStock ?? 0,
          createdAt: toDate(r.createdAt),
          updatedAt: toDate(r.updatedAt),
        },
      });
    });

    await migrateTable("User", all("User"), async (r) => {
      await tx.user.create({
        data: {
          id: r.id,
          name: r.name,
          email: r.email,
          passwordHash: r.passwordHash,
          role: r.role,
          isActive: toBool(r.isActive) ?? true,
          language: r.language ?? "en",
          createdAt: toDate(r.createdAt),
          updatedAt: toDate(r.updatedAt),
        },
      });
    });

    await migrateTable("Session", all("Session"), async (r) => {
      await tx.session.create({
        data: {
          id: r.id,
          userId: r.userId,
          expiresAt: toDate(r.expiresAt),
          createdAt: toDate(r.createdAt),
        },
      });
    });

    await migrateTable("ShopSetting", all("ShopSetting"), async (r) => {
      await tx.shopSetting.create({
        data: {
          id: r.id,
          shopName: r.shopName,
          address: r.address ?? null,
          phone: r.phone ?? null,
          gstNumber: r.gstNumber ?? null,
          invoicePrefix: r.invoicePrefix,
          updatedAt: toDate(r.updatedAt),
        },
      });
    });

    await migrateTable("Purchase", all("Purchase"), async (r) => {
      await tx.purchase.create({
        data: {
          id: r.id,
          supplierId: r.supplierId ?? null,
          date: toDate(r.date),
          total: toNumber(r.total) ?? 0,
          paidAmount: toNumber(r.paidAmount) ?? 0,
          paymentStatus: r.paymentStatus,
          createdAt: toDate(r.createdAt),
        },
      });
    });

    await migrateTable("PurchaseItem", all("PurchaseItem"), async (r) => {
      await tx.purchaseItem.create({
        data: {
          id: r.id,
          purchaseId: r.purchaseId,
          productId: r.productId,
          quantity: r.quantity,
          costPrice: toNumber(r.costPrice) ?? 0,
        },
      });
    });

    await migrateTable("Sale", all("Sale"), async (r) => {
      await tx.sale.create({
        data: {
          id: r.id,
          invoiceNumber: r.invoiceNumber ?? null,
          customerId: r.customerId ?? null,
          date: toDate(r.date),
          discount: toNumber(r.discount) ?? 0,
          total: toNumber(r.total) ?? 0,
          paidAmount: toNumber(r.paidAmount) ?? 0,
          paymentStatus: r.paymentStatus,
          createdAt: toDate(r.createdAt),
        },
      });
    });

    await migrateTable("SaleItem", all("SaleItem"), async (r) => {
      await tx.saleItem.create({
        data: {
          id: r.id,
          saleId: r.saleId,
          productId: r.productId,
          quantity: r.quantity,
          price: toNumber(r.price) ?? 0,
          costPrice: toNumber(r.costPrice) ?? 0,
        },
      });
    });

    await migrateTable("Payment", all("Payment"), async (r) => {
      await tx.payment.create({
        data: {
          id: r.id,
          type: r.type,
          customerId: r.customerId ?? null,
          supplierId: r.supplierId ?? null,
          saleId: r.saleId ?? null,
          purchaseId: r.purchaseId ?? null,
          amount: toNumber(r.amount) ?? 0,
          method: r.method,
          reference: r.reference ?? null,
          notes: r.notes ?? null,
          date: toDate(r.date),
          userId: r.userId ?? null,
          createdAt: toDate(r.createdAt),
        },
      });
    });

    await migrateTable("StockMovement", all("StockMovement"), async (r) => {
      await tx.stockMovement.create({
        data: {
          id: r.id,
          productId: r.productId,
          type: r.type,
          quantity: r.quantity,
          reason: r.reason ?? null,
          referenceType: r.referenceType ?? null,
          referenceId: r.referenceId ?? null,
          userId: r.userId ?? null,
          createdAt: toDate(r.createdAt),
        },
      });
    });

    await migrateTable("AuditLog", all("AuditLog"), async (r) => {
      await tx.auditLog.create({
        data: {
          id: r.id,
          userId: r.userId ?? null,
          action: r.action,
          entity: r.entity,
          entityId: r.entityId ?? null,
          details: r.details ?? null,
          createdAt: toDate(r.createdAt),
        },
      });
    });

    await migrateTable("SaleReturn", all("SaleReturn"), async (r) => {
      await tx.saleReturn.create({
        data: {
          id: r.id,
          saleId: r.saleId,
          customerId: r.customerId ?? null,
          date: toDate(r.date),
          total: toNumber(r.total) ?? 0,
          reason: r.reason ?? null,
          refundMethod: r.refundMethod ?? null,
          refundAmount: toNumber(r.refundAmount) ?? 0,
          creditAmount: toNumber(r.creditAmount) ?? 0,
          status: r.status,
          cancelledAt: toDate(r.cancelledAt),
          cancellationReason: r.cancellationReason ?? null,
          cancelledByUserId: r.cancelledByUserId ?? null,
          userId: r.userId ?? null,
          createdAt: toDate(r.createdAt),
        },
      });
    });

    await migrateTable("SaleReturnItem", all("SaleReturnItem"), async (r) => {
      await tx.saleReturnItem.create({
        data: {
          id: r.id,
          saleReturnId: r.saleReturnId,
          productId: r.productId,
          quantity: r.quantity,
          price: toNumber(r.price) ?? 0,
          costPrice: toNumber(r.costPrice) ?? 0,
          condition: r.condition,
        },
      });
    });

    await migrateTable("PurchaseReturn", all("PurchaseReturn"), async (r) => {
      await tx.purchaseReturn.create({
        data: {
          id: r.id,
          purchaseId: r.purchaseId,
          supplierId: r.supplierId ?? null,
          date: toDate(r.date),
          total: toNumber(r.total) ?? 0,
          reason: r.reason ?? null,
          refundMethod: r.refundMethod ?? null,
          refundAmount: toNumber(r.refundAmount) ?? 0,
          creditAmount: toNumber(r.creditAmount) ?? 0,
          status: r.status,
          cancelledAt: toDate(r.cancelledAt),
          cancellationReason: r.cancellationReason ?? null,
          cancelledByUserId: r.cancelledByUserId ?? null,
          userId: r.userId ?? null,
          createdAt: toDate(r.createdAt),
        },
      });
    });

    await migrateTable("PurchaseReturnItem", all("PurchaseReturnItem"), async (r) => {
      await tx.purchaseReturnItem.create({
        data: {
          id: r.id,
          purchaseReturnId: r.purchaseReturnId,
          productId: r.productId,
          quantity: r.quantity,
          costPrice: toNumber(r.costPrice) ?? 0,
        },
      });
    });

    await migrateTable("ExpenseCategory", all("ExpenseCategory"), async (r) => {
      await tx.expenseCategory.create({
        data: {
          id: r.id,
          name: r.name,
          createdAt: toDate(r.createdAt),
          updatedAt: toDate(r.updatedAt),
        },
      });
    });

    await migrateTable("Expense", all("Expense"), async (r) => {
      await tx.expense.create({
        data: {
          id: r.id,
          categoryId: r.categoryId,
          amount: toNumber(r.amount) ?? 0,
          date: toDate(r.date),
          method: r.method,
          notes: r.notes ?? null,
          status: r.status,
          cancelledAt: toDate(r.cancelledAt),
          cancelledByUserId: r.cancelledByUserId ?? null,
          userId: r.userId ?? null,
          createdAt: toDate(r.createdAt),
          updatedAt: toDate(r.updatedAt),
        },
      });
    });
  }, { timeout: 300000 });

  const tables = [
    "Category", "Supplier", "Customer", "Product", "User", "Session", "ShopSetting",
    "Purchase", "PurchaseItem", "Sale", "SaleItem", "Payment", "StockMovement",
    "AuditLog", "SaleReturn", "SaleReturnItem", "PurchaseReturn",
    "PurchaseReturnItem", "ExpenseCategory", "Expense",
  ];

  for (const table of tables) {
    const sequenceName = await prisma.$queryRawUnsafe(
      `SELECT pg_get_serial_sequence('"${table}"', 'id') AS seq`
    );
    const seq = sequenceName?.[0]?.seq;
    if (seq) {
      await prisma.$executeRawUnsafe(
        `SELECT setval('${seq}', COALESCE((SELECT MAX(id) FROM "${table}"), 1), (SELECT MAX(id) IS NOT NULL FROM "${table}"))`
      );
    }
  }

  console.log("Data migration complete.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    sqlite.close();
    await prisma.$disconnect();
  });
