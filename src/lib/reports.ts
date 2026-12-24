import { prisma } from "./prisma";

export type DateRange = { from: Date; to: Date };

export function parseDateRange(from?: string, to?: string): { from: Date; to: Date; error?: string } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let fromDate = new Date(today);
  fromDate.setDate(fromDate.getDate() - 29);

  let toDate = new Date(today);
  toDate.setHours(23, 59, 59, 999);

  if (from) {
    const parsed = new Date(from);
    if (Number.isNaN(parsed.getTime())) return { from: fromDate, to: toDate, error: "Invalid from date." };
    fromDate = parsed;
    fromDate.setHours(0, 0, 0, 0);
  }

  if (to) {
    const parsed = new Date(to);
    if (Number.isNaN(parsed.getTime())) return { from: fromDate, to: toDate, error: "Invalid to date." };
    toDate = parsed;
    toDate.setHours(23, 59, 59, 999);
  }

  if (fromDate > toDate) {
    return { from: fromDate, to: toDate, error: "From date must be before to date." };
  }

  return { from: fromDate, to: toDate };
}

export async function getSalesReport(range: DateRange) {
  const sales = await prisma.sale.findMany({
    where: { date: { gte: range.from, lte: range.to } },
    include: { customer: true, items: { include: { product: true } } },
    orderBy: { date: "asc" },
  });

  const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);
  const invoiceCount = sales.length;
  const totalDiscount = sales.reduce((sum, s) => sum + s.discount, 0);

  const byDateMap = new Map<string, { total: number; count: number }>();
  for (const s of sales) {
    const key = s.date.toISOString().slice(0, 10);
    const entry = byDateMap.get(key) ?? { total: 0, count: 0 };
    entry.total += s.total;
    entry.count += 1;
    byDateMap.set(key, entry);
  }
  const byDate = Array.from(byDateMap.entries()).map(([date, v]) => ({ date, ...v }));

  const byCustomerMap = new Map<string, { total: number; count: number }>();
  for (const s of sales) {
    const name = s.customer?.name ?? "Walk-in";
    const entry = byCustomerMap.get(name) ?? { total: 0, count: 0 };
    entry.total += s.total;
    entry.count += 1;
    byCustomerMap.set(name, entry);
  }
  const byCustomer = Array.from(byCustomerMap.entries())
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.total - a.total);

  const productMap = new Map<number, { name: string; sku: string; quantity: number; revenue: number }>();
  for (const s of sales) {
    for (const item of s.items) {
      const entry = productMap.get(item.productId) ?? {
        name: item.product.name,
        sku: item.product.sku,
        quantity: 0,
        revenue: 0,
      };
      entry.quantity += item.quantity;
      entry.revenue += item.quantity * item.price;
      productMap.set(item.productId, entry);
    }
  }
  const topProducts = Array.from(productMap.values()).sort((a, b) => b.quantity - a.quantity).slice(0, 10);

  return { totalRevenue, invoiceCount, totalDiscount, byDate, byCustomer, topProducts };
}

export async function getPurchaseReport(range: DateRange) {
  const purchases = await prisma.purchase.findMany({
    where: { date: { gte: range.from, lte: range.to } },
    include: { supplier: true, items: { include: { product: true } } },
    orderBy: { date: "asc" },
  });

  const totalAmount = purchases.reduce((sum, p) => sum + p.total, 0);
  const count = purchases.length;

  const byDateMap = new Map<string, { total: number; count: number }>();
  for (const p of purchases) {
    const key = p.date.toISOString().slice(0, 10);
    const entry = byDateMap.get(key) ?? { total: 0, count: 0 };
    entry.total += p.total;
    entry.count += 1;
    byDateMap.set(key, entry);
  }
  const byDate = Array.from(byDateMap.entries()).map(([date, v]) => ({ date, ...v }));

  const bySupplierMap = new Map<string, { total: number; count: number }>();
  for (const p of purchases) {
    const name = p.supplier?.name ?? "Unknown";
    const entry = bySupplierMap.get(name) ?? { total: 0, count: 0 };
    entry.total += p.total;
    entry.count += 1;
    bySupplierMap.set(name, entry);
  }
  const bySupplier = Array.from(bySupplierMap.entries())
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.total - a.total);

  return { totalAmount, count, byDate, bySupplier };
}

export async function getInventoryReport() {
  const products = await prisma.product.findMany({
    orderBy: { name: "asc" },
    include: { category: true, supplier: true },
  });

  const items = products.map((p) => ({
    id: p.id,
    name: p.name,
    sku: p.sku,
    stock: p.stock,
    minStock: p.minStock,
    costPrice: p.costPrice,
    sellingPrice: p.sellingPrice,
    valuation: p.stock * p.costPrice,
    category: p.category?.name ?? "-",
    supplier: p.supplier?.name ?? "-",
  }));

  const lowStock = items.filter((p) => p.stock > 0 && p.stock <= p.minStock);
  const outOfStock = items.filter((p) => p.stock <= 0);
  const totalValuation = items.reduce((sum, p) => sum + p.valuation, 0);

  return { items, lowStock, outOfStock, totalValuation };
}

export async function getProfitLoss(range: DateRange) {
  const sales = await prisma.sale.findMany({
    where: { date: { gte: range.from, lte: range.to } },
    include: { items: { include: { product: true } } },
  });

  const revenue = sales.reduce((sum, s) => sum + s.total, 0);
  const discountTotal = sales.reduce((sum, s) => sum + s.discount, 0);

  // COGS uses current product costPrice * quantity sold (approximation).
  const cogs = sales.reduce((sum, s) => {
    return (
      sum +
      s.items.reduce((itemSum, item) => itemSum + item.quantity * item.product.costPrice, 0)
    );
  }, 0);

  const grossProfit = revenue - cogs;

  return { revenue, cogs, grossProfit, discountTotal, invoiceCount: sales.length };
}

export async function getMonthlyRevenue(range: DateRange) {
  const sales = await prisma.sale.findMany({
    where: { date: { gte: range.from, lte: range.to } },
    select: { date: true, total: true },
  });

  const map = new Map<string, number>();
  for (const s of sales) {
    const key = `${s.date.getFullYear()}-${String(s.date.getMonth() + 1).padStart(2, "0")}`;
    map.set(key, (map.get(key) ?? 0) + s.total);
  }

  return Array.from(map.entries())
    .map(([month, revenue]) => ({ month, revenue }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

export async function generateCsv(type: string, range: DateRange): Promise<string> {
  if (type === "sales") {
    const sales = await prisma.sale.findMany({
      where: { date: { gte: range.from, lte: range.to } },
      include: { customer: true },
      orderBy: { date: "asc" },
    });
    const lines = ["Invoice,Date,Customer,Discount,Total"];
    for (const s of sales) {
      lines.push(
        `${s.invoiceNumber ?? s.id},${s.date.toISOString().slice(0, 10)},${csvEscape(s.customer?.name ?? "Walk-in")},${s.discount.toFixed(2)},${s.total.toFixed(2)}`
      );
    }
    return lines.join("\n");
  }

  if (type === "purchases") {
    const purchases = await prisma.purchase.findMany({
      where: { date: { gte: range.from, lte: range.to } },
      include: { supplier: true },
      orderBy: { date: "asc" },
    });
    const lines = ["Purchase,Date,Supplier,Total"];
    for (const p of purchases) {
      lines.push(
        `${p.id},${p.date.toISOString().slice(0, 10)},${csvEscape(p.supplier?.name ?? "Unknown")},${p.total.toFixed(2)}`
      );
    }
    return lines.join("\n");
  }

  if (type === "inventory") {
    const report = await getInventoryReport();
    const lines = ["Product,SKU,Stock,MinStock,CostPrice,SellingPrice,Valuation"];
    for (const item of report.items) {
      lines.push(
        `${csvEscape(item.name)},${item.sku},${item.stock},${item.minStock},${item.costPrice.toFixed(2)},${item.sellingPrice.toFixed(2)},${item.valuation.toFixed(2)}`
      );
    }
    return lines.join("\n");
  }

  if (type === "profit") {
    const pl = await getProfitLoss(range);
    return [
      "Metric,Value",
      `Revenue,${pl.revenue.toFixed(2)}`,
      `COGS,${pl.cogs.toFixed(2)}`,
      `Gross Profit,${pl.grossProfit.toFixed(2)}`,
      `Discounts,${pl.discountTotal.toFixed(2)}`,
      `Invoice Count,${pl.invoiceCount}`,
    ].join("\n");
  }

  if (type === "customer-outstanding") {
    const report = await getCustomerOutstandingReport();
    const lines = ["Customer,Phone,Outstanding"];
    for (const r of report.rows) {
      lines.push(`${csvEscape(r.name)},${r.phone ?? ""},${r.outstanding.toFixed(2)}`);
    }
    lines.push(`Total,,${report.total.toFixed(2)}`);
    return lines.join("\n");
  }

  if (type === "supplier-outstanding") {
    const report = await getSupplierOutstandingReport();
    const lines = ["Supplier,Phone,Payable"];
    for (const r of report.rows) {
      lines.push(`${csvEscape(r.name)},${r.phone ?? ""},${r.payable.toFixed(2)}`);
    }
    lines.push(`Total,,${report.total.toFixed(2)}`);
    return lines.join("\n");
  }

  if (type === "payments") {
    const report = await getPaymentCollectionReport(range);
    const lines = ["Date,Type,Party,Method,Amount,Reference"];
    for (const p of report.payments) {
      const party = p.type === "CUSTOMER" ? (p.customer?.name ?? "") : (p.supplier?.name ?? "");
      lines.push(
        `${p.date.toISOString().slice(0, 10)},${p.type},${csvEscape(party)},${p.method},${Number(p.amount).toFixed(2)},${csvEscape(p.reference ?? "")}`
      );
    }
    return lines.join("\n");
  }

  return "Unsupported report type";
}

function csvEscape(value: string) {
  if (value.includes(",") || value.includes("\"") || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function getCustomerOutstandingReport() {
  const customers = await prisma.customer.findMany({ include: { sales: { select: { total: true } } } });
  const payments = await prisma.payment.findMany({ where: { type: "CUSTOMER" }, select: { customerId: true, amount: true } });
  const paidByCustomer = new Map<number, number>();
  for (const p of payments) {
    if (p.customerId == null) continue;
    paidByCustomer.set(p.customerId, (paidByCustomer.get(p.customerId) ?? 0) + Number(p.amount));
  }
  const rows = customers
    .map((c) => {
      const totalSales = c.sales.reduce((sum, s) => sum + s.total, 0);
      const paid = paidByCustomer.get(c.id) ?? 0;
      const outstanding = totalSales - paid;
      return { id: c.id, name: c.name, phone: c.phone, outstanding };
    })
    .filter((r) => r.outstanding > 0)
    .sort((a, b) => b.outstanding - a.outstanding);
  const total = rows.reduce((sum, r) => sum + r.outstanding, 0);
  return { rows, total };
}

export async function getSupplierOutstandingReport() {
  const suppliers = await prisma.supplier.findMany({ include: { purchases: { select: { total: true } } } });
  const payments = await prisma.payment.findMany({ where: { type: "SUPPLIER" }, select: { supplierId: true, amount: true } });
  const paidBySupplier = new Map<number, number>();
  for (const p of payments) {
    if (p.supplierId == null) continue;
    paidBySupplier.set(p.supplierId, (paidBySupplier.get(p.supplierId) ?? 0) + Number(p.amount));
  }
  const rows = suppliers
    .map((s) => {
      const totalPurch = s.purchases.reduce((sum, p) => sum + p.total, 0);
      const paid = paidBySupplier.get(s.id) ?? 0;
      const payable = totalPurch - paid;
      return { id: s.id, name: s.name, phone: s.phone, payable };
    })
    .filter((r) => r.payable > 0)
    .sort((a, b) => b.payable - a.payable);
  const total = rows.reduce((sum, r) => sum + r.payable, 0);
  return { rows, total };
}

export async function getPaymentCollectionReport(range: DateRange) {
  const payments = await prisma.payment.findMany({
    where: { date: { gte: range.from, lte: range.to } },
    include: { customer: true, supplier: true },
    orderBy: { date: "asc" },
  });
  const totalReceived = payments.filter((p) => p.type === "CUSTOMER").reduce((sum, p) => sum + Number(p.amount), 0);
  const totalPaid = payments.filter((p) => p.type === "SUPPLIER").reduce((sum, p) => sum + Number(p.amount), 0);
  const byMethodMap = new Map<string, number>();
  for (const p of payments) {
    byMethodMap.set(p.method, (byMethodMap.get(p.method) ?? 0) + Number(p.amount));
  }
  const byMethod = Array.from(byMethodMap.entries()).map(([method, total]) => ({ method, total }));
  return { payments, totalReceived, totalPaid, byMethod };
}
