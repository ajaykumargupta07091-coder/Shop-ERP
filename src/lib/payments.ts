import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import type { Payment } from "@prisma/client";
import { logAudit } from "./audit";
import { ValidationError } from "./errors";

const Decimal = Prisma.Decimal;

export type PaymentMethodValue = "CASH" | "UPI" | "BANK_TRANSFER" | "CHEQUE" | "OTHER";

export type CreateCustomerPaymentInput = {
  customerId: number;
  saleId?: number | null;
  amount: number;
  method: PaymentMethodValue;
  reference?: string | null;
  notes?: string | null;
  date?: Date;
  userId?: number | null;
};

export type CreateSupplierPaymentInput = {
  supplierId: number;
  purchaseId?: number | null;
  amount: number;
  method: PaymentMethodValue;
  reference?: string | null;
  notes?: string | null;
  date?: Date;
  userId?: number | null;
};

function toDecimal(value: number | string | Prisma.Decimal): Prisma.Decimal {
  return new Decimal(value as never);
}

function round2(d: Prisma.Decimal): Prisma.Decimal {
  return d.toDecimalPlaces(2);
}

// Repeated submits (double click, retry) send the same payment details again.
// If an identical payment was saved moments ago, return that payment instead of creating a duplicate.
const DUPLICATE_WINDOW_MS = 5000;

type PaymentFingerprint = {
  type: "CUSTOMER" | "SUPPLIER";
  customerId: number | null;
  supplierId: number | null;
  saleId: number | null;
  purchaseId: number | null;
  amount: Prisma.Decimal;
  method: string;
  reference: string | null;
  notes: string | null;
  userId: number | null;
};

async function findRecentDuplicatePayment(tx: Prisma.TransactionClient, input: PaymentFingerprint): Promise<Payment | null> {
  const since = new Date(Date.now() - DUPLICATE_WINDOW_MS);
  const candidates = await tx.payment.findMany({
    where: {
      type: input.type,
      customerId: input.customerId,
      supplierId: input.supplierId,
      saleId: input.saleId,
      purchaseId: input.purchaseId,
      method: input.method as never,
      reference: input.reference,
      notes: input.notes,
      userId: input.userId,
      createdAt: { gte: since },
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  return candidates.find((c) => toDecimal(c.amount).equals(input.amount)) ?? null;
}

export async function createCustomerPayment(input: CreateCustomerPaymentInput) {
  const { customerId, saleId, method, reference, notes, userId } = input;
  const amount = Number(input.amount);

  if (!Number.isInteger(customerId) || customerId <= 0) throw new ValidationError("A valid customer is required.");
  if (Number.isNaN(amount) || amount <= 0) throw new ValidationError("Payment amount must be greater than zero.");
  if (!["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"].includes(method)) throw new ValidationError("Invalid payment method.");

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new ValidationError("Customer does not exist.");

  const amtDec = round2(toDecimal(amount));

  return prisma.$transaction(async (tx) => {
    const duplicate = await findRecentDuplicatePayment(tx, {
      type: "CUSTOMER",
      customerId,
      supplierId: null,
      saleId: saleId ?? null,
      purchaseId: null,
      amount: amtDec,
      method,
      reference: reference ?? null,
      notes: notes ?? null,
      userId: userId ?? null,
    });
    if (duplicate) return duplicate;

    if (!saleId) {
      // On-account (advance) payment. It reduces the customer's net outstanding balance.
      // It is not linked to an invoice, so invoice paid amount and status do not change.
      const sales = await tx.sale.findMany({
        where: { customerId },
        select: { total: true, paidAmount: true },
      });
      const unpaid = sales.reduce((sum, s) => sum.add(toDecimal(s.total).sub(toDecimal(s.paidAmount))), new Decimal(0));
      const advances = await tx.payment.findMany({
        where: { customerId, type: "CUSTOMER", saleId: null },
        select: { amount: true },
      });
      const netOutstanding = clampZero(unpaid.sub(sumAmounts(advances)));
      if (amtDec.greaterThan(netOutstanding)) {
        throw new ValidationError("Payment exceeds the customer's total outstanding balance.");
      }

      const payment = await tx.payment.create({
        data: {
          type: "CUSTOMER",
          customerId,
          saleId: null,
          amount: amtDec,
          method: method as never,
          reference: reference ?? null,
          notes: notes ?? null,
          date: input.date ?? new Date(),
          userId: userId ?? null,
        },
      });
      await logAudit({ userId: userId ?? null, action: "CREATE", entity: "Payment", entityId: payment.id, details: `Customer on-account payment ${amount} (method ${method})` });
      return payment;
    }

    const sale = await tx.sale.findUnique({ where: { id: saleId } });
    if (!sale) throw new ValidationError("Sale does not exist.");
    if (sale.customerId !== customerId) throw new ValidationError("Sale does not belong to this customer.");

    // A linked payment must not push the customer's net balance below zero.
    const allSales = await tx.sale.findMany({ where: { customerId }, select: { total: true, paidAmount: true } });
    const totalUnpaid = allSales.reduce((sum, s) => sum.add(toDecimal(s.total).sub(toDecimal(s.paidAmount))), new Decimal(0));
    const advances = await tx.payment.findMany({ where: { customerId, type: "CUSTOMER", saleId: null }, select: { amount: true } });
    const netOutstanding = clampZero(totalUnpaid.sub(sumAmounts(advances)));
    if (amtDec.greaterThan(netOutstanding)) {
      throw new ValidationError("Payment exceeds the customer's total outstanding balance.");
    }

    const alreadyPaid = toDecimal(sale.paidAmount);
    const total = toDecimal(sale.total);
    if (alreadyPaid.add(amtDec).greaterThan(total)) {
      throw new ValidationError("Payment exceeds the remaining balance of this invoice.");
    }
    const newPaid = round2(alreadyPaid.add(amtDec));

    const payment = await tx.payment.create({
      data: {
        type: "CUSTOMER",
        customerId,
        saleId,
        amount: amtDec,
        method: method as never,
        reference: reference ?? null,
        notes: notes ?? null,
        date: input.date ?? new Date(),
        userId: userId ?? null,
      },
    });

    let status: "PARTIAL" | "PAID" = "PARTIAL";
    if (newPaid.greaterThanOrEqualTo(total)) status = "PAID";
    await tx.sale.update({
      where: { id: sale.id },
      data: { paidAmount: newPaid, paymentStatus: status as never },
    });

    await logAudit({ userId: userId ?? null, action: "CREATE", entity: "Payment", entityId: payment.id, details: `Customer payment ${amount} (method ${method})` });

    return payment;
  });
}

export async function createSupplierPayment(input: CreateSupplierPaymentInput) {
  const { supplierId, purchaseId, method, reference, notes, userId } = input;
  const amount = Number(input.amount);

  if (!Number.isInteger(supplierId) || supplierId <= 0) throw new ValidationError("A valid supplier is required.");
  if (Number.isNaN(amount) || amount <= 0) throw new ValidationError("Payment amount must be greater than zero.");
  if (!["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"].includes(method)) throw new ValidationError("Invalid payment method.");

  const supplier = await prisma.supplier.findUnique({ where: { id: supplierId } });
  if (!supplier) throw new ValidationError("Supplier does not exist.");

  const amtDec = round2(toDecimal(amount));

  return prisma.$transaction(async (tx) => {
    const duplicate = await findRecentDuplicatePayment(tx, {
      type: "SUPPLIER",
      customerId: null,
      supplierId,
      saleId: null,
      purchaseId: purchaseId ?? null,
      amount: amtDec,
      method,
      reference: reference ?? null,
      notes: notes ?? null,
      userId: userId ?? null,
    });
    if (duplicate) return duplicate;

    if (!purchaseId) {
      // On-account payment to a supplier. It reduces the net payable balance.
      // It is not linked to a purchase, so purchase paid amount and status do not change.
      const purchases = await tx.purchase.findMany({
        where: { supplierId },
        select: { total: true, paidAmount: true },
      });
      const payable = purchases.reduce((sum, p) => sum.add(toDecimal(p.total).sub(toDecimal(p.paidAmount))), new Decimal(0));
      const advances = await tx.payment.findMany({
        where: { supplierId, type: "SUPPLIER", purchaseId: null },
        select: { amount: true },
      });
      const netPayable = clampZero(payable.sub(sumAmounts(advances)));
      if (amtDec.greaterThan(netPayable)) {
        throw new ValidationError("Payment exceeds the supplier's total payable balance.");
      }

      const payment = await tx.payment.create({
        data: {
          type: "SUPPLIER",
          supplierId,
          purchaseId: null,
          amount: amtDec,
          method: method as never,
          reference: reference ?? null,
          notes: notes ?? null,
          date: input.date ?? new Date(),
          userId: userId ?? null,
        },
      });
      await logAudit({ userId: userId ?? null, action: "CREATE", entity: "Payment", entityId: payment.id, details: `Supplier on-account payment ${amount} (method ${method})` });
      return payment;
    }

    const purchase = await tx.purchase.findUnique({ where: { id: purchaseId } });
    if (!purchase) throw new ValidationError("Purchase does not exist.");
    if (purchase.supplierId !== supplierId) throw new ValidationError("Purchase does not belong to this supplier.");

    // A linked payment must not push the supplier's net payable below zero.
    const allPurchases = await tx.purchase.findMany({ where: { supplierId }, select: { total: true, paidAmount: true } });
    const totalPayable = allPurchases.reduce((sum, p) => sum.add(toDecimal(p.total).sub(toDecimal(p.paidAmount))), new Decimal(0));
    const advances = await tx.payment.findMany({ where: { supplierId, type: "SUPPLIER", purchaseId: null }, select: { amount: true } });
    const netPayable = clampZero(totalPayable.sub(sumAmounts(advances)));
    if (amtDec.greaterThan(netPayable)) {
      throw new ValidationError("Payment exceeds the supplier's total payable balance.");
    }

    const alreadyPaid = toDecimal(purchase.paidAmount);
    const total = toDecimal(purchase.total);
    if (alreadyPaid.add(amtDec).greaterThan(total)) {
      throw new ValidationError("Payment exceeds the remaining balance of this purchase.");
    }
    const newPaid = round2(alreadyPaid.add(amtDec));

    const payment = await tx.payment.create({
      data: {
        type: "SUPPLIER",
        supplierId,
        purchaseId,
        amount: amtDec,
        method: method as never,
        reference: reference ?? null,
        notes: notes ?? null,
        date: input.date ?? new Date(),
        userId: userId ?? null,
      },
    });

    let status: "PARTIAL" | "PAID" = "PARTIAL";
    if (newPaid.greaterThanOrEqualTo(total)) status = "PAID";
    await tx.purchase.update({
      where: { id: purchase.id },
      data: { paidAmount: newPaid, paymentStatus: status as never },
    });

    await logAudit({ userId: userId ?? null, action: "CREATE", entity: "Payment", entityId: payment.id, details: `Supplier payment ${amount} (method ${method})` });

    return payment;
  });
}

export async function deletePayment(paymentId: number, userId: number | null, role: string) {
  if (!["ADMIN", "MANAGER"].includes(role)) throw new ValidationError("You do not have permission to delete payments.");

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { id: paymentId } });
    if (!payment) throw new ValidationError("Payment not found.");

    if (payment.saleId) {
      const sale = await tx.sale.findUnique({ where: { id: payment.saleId } });
      if (sale) {
        const newPaid = toDecimal(sale.paidAmount).sub(toDecimal(payment.amount));
        const total = toDecimal(sale.total);
        let status: "UNPAID" | "PARTIAL" | "PAID" = "UNPAID";
        if (newPaid.greaterThanOrEqualTo(total) && newPaid.greaterThan(0)) status = "PAID";
        else if (newPaid.greaterThan(0)) status = "PARTIAL";
        else status = "UNPAID";
        await tx.sale.update({
          where: { id: sale.id },
          data: { paidAmount: round2(newPaid.greaterThan(0) ? newPaid : new Decimal(0)), paymentStatus: status as never },
        });
      }
    }

    if (payment.purchaseId) {
      const purchase = await tx.purchase.findUnique({ where: { id: payment.purchaseId } });
      if (purchase) {
        const newPaid = toDecimal(purchase.paidAmount).sub(toDecimal(payment.amount));
        const total = toDecimal(purchase.total);
        let status: "UNPAID" | "PARTIAL" | "PAID" = "UNPAID";
        if (newPaid.greaterThanOrEqualTo(total) && newPaid.greaterThan(0)) status = "PAID";
        else if (newPaid.greaterThan(0)) status = "PARTIAL";
        else status = "UNPAID";
        await tx.purchase.update({
          where: { id: purchase.id },
          data: { paidAmount: round2(newPaid.greaterThan(0) ? newPaid : new Decimal(0)), paymentStatus: status as never },
        });
      }
    }

    await tx.payment.delete({ where: { id: paymentId } });
    await logAudit({ userId, action: "DELETE", entity: "Payment", entityId: paymentId, details: `Deleted payment ${payment.amount}` });
  });
}

// Outstanding totals
// Outstanding = unpaid amount on sales minus advance (unallocated) payments.
// This matches the customer ledger, which credits every customer payment.
function sumAmounts(rows: { amount: Prisma.Decimal }[]): Prisma.Decimal {
  return rows.reduce((sum, r) => sum.add(toDecimal(r.amount)), new Decimal(0));
}

function clampZero(value: Prisma.Decimal): Prisma.Decimal {
  const rounded = round2(value);
  return rounded.greaterThan(0) ? rounded : new Decimal(0);
}

export async function getTotalCustomerOutstanding() {
  const [sales, advances, returns] = await Promise.all([
    prisma.sale.findMany({ select: { total: true, paidAmount: true } }),
    prisma.payment.findMany({ where: { type: "CUSTOMER", saleId: null }, select: { amount: true } }),
    prisma.saleReturn.findMany({ where: { status: "ACTIVE" }, select: { total: true } }),
  ]);
  const unpaid = sales.reduce((sum, s) => sum.add(toDecimal(s.total).sub(toDecimal(s.paidAmount))), new Decimal(0));
  const returnedTotal = returns.reduce((sum, r) => sum.add(toDecimal(r.total)), new Decimal(0));
  return clampZero(unpaid.sub(sumAmounts(advances)).sub(returnedTotal));
}

export async function getTotalSupplierPayable() {
  const [purchases, advances] = await Promise.all([
    prisma.purchase.findMany({ select: { total: true, paidAmount: true } }),
    prisma.payment.findMany({ where: { type: "SUPPLIER", purchaseId: null }, select: { amount: true } }),
  ]);
  const unpaid = purchases.reduce((sum, p) => sum.add(toDecimal(p.total).sub(toDecimal(p.paidAmount))), new Decimal(0));
  return clampZero(unpaid.sub(sumAmounts(advances)));
}

export async function getCustomerOutstanding(customerId: number) {
  const [sales, advances, returns] = await Promise.all([
    prisma.sale.findMany({ where: { customerId }, select: { total: true, paidAmount: true } }),
    prisma.payment.findMany({ where: { customerId, type: "CUSTOMER", saleId: null }, select: { amount: true } }),
    prisma.saleReturn.findMany({ where: { customerId, status: "ACTIVE" }, select: { total: true } }),
  ]);
  const unpaid = sales.reduce((sum, s) => sum.add(toDecimal(s.total).sub(toDecimal(s.paidAmount))), new Decimal(0));
  const returnedTotal = returns.reduce((sum, r) => sum.add(toDecimal(r.total)), new Decimal(0));
  return clampZero(unpaid.sub(sumAmounts(advances)).sub(returnedTotal));
}

export async function getSupplierPayable(supplierId: number) {
  const [purchases, advances] = await Promise.all([
    prisma.purchase.findMany({ where: { supplierId }, select: { total: true, paidAmount: true } }),
    prisma.payment.findMany({ where: { supplierId, type: "SUPPLIER", purchaseId: null }, select: { amount: true } }),
  ]);
  const unpaid = purchases.reduce((sum, p) => sum.add(toDecimal(p.total).sub(toDecimal(p.paidAmount))), new Decimal(0));
  return clampZero(unpaid.sub(sumAmounts(advances)));
}

// Lists for the Record Payment page
export async function getCustomersWithOutstanding() {
  const [customers, returns] = await Promise.all([
    prisma.customer.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        phone: true,
        sales: { select: { total: true, paidAmount: true } },
        payments: { where: { type: "CUSTOMER", saleId: null }, select: { amount: true } },
      },
    }),
    prisma.saleReturn.findMany({ where: { status: "ACTIVE" }, select: { customerId: true, total: true } }),
  ]);
  const returnsByCustomer = new Map<number, Prisma.Decimal>();
  for (const r of returns) {
    if (r.customerId == null) continue;
    const prev = returnsByCustomer.get(r.customerId) ?? new Decimal(0);
    returnsByCustomer.set(r.customerId, prev.add(toDecimal(r.total)));
  }
  return customers.map((c) => {
    const unpaid = c.sales.reduce((sum, s) => sum.add(toDecimal(s.total).sub(toDecimal(s.paidAmount))), new Decimal(0));
    const returnedTotal = returnsByCustomer.get(c.id) ?? new Decimal(0);
    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      outstanding: clampZero(unpaid.sub(sumAmounts(c.payments)).sub(returnedTotal)).toNumber(),
    };
  });
}

export async function getSuppliersWithPayable() {
  const suppliers = await prisma.supplier.findMany({
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      phone: true,
      purchases: { select: { total: true, paidAmount: true } },
      payments: { where: { type: "SUPPLIER", purchaseId: null }, select: { amount: true } },
    },
  });
  return suppliers.map((s) => {
    const unpaid = s.purchases.reduce((sum, p) => sum.add(toDecimal(p.total).sub(toDecimal(p.paidAmount))), new Decimal(0));
    return {
      id: s.id,
      name: s.name,
      phone: s.phone,
      payable: clampZero(unpaid.sub(sumAmounts(s.payments))).toNumber(),
    };
  });
}

// Ledger
export type LedgerEntry = {
  date: Date;
  type: string;
  reference: string;
  debit: number;
  credit: number;
  balance: number;
};

export async function getCustomerLedger(customerId: number): Promise<{ entries: LedgerEntry[]; opening: number; closing: number }> {
  const [sales, payments, returns] = await Promise.all([
    prisma.sale.findMany({ where: { customerId }, orderBy: { date: "asc" } }),
    prisma.payment.findMany({ where: { customerId, type: "CUSTOMER" }, orderBy: { date: "asc" } }),
    prisma.saleReturn.findMany({ where: { customerId, status: "ACTIVE" }, orderBy: { date: "asc" } }),
  ]);

  type Raw = { date: Date; sortKey: number; type: string; reference: string; debit: number; credit: number };
  const raw: Raw[] = [];
  for (const s of sales) {
    raw.push({ date: s.date, sortKey: 0, type: "Sale", reference: s.invoiceNumber ?? `Sale #${s.id}`, debit: Number(s.total), credit: 0 });
  }
  for (const r of returns) {
    raw.push({
      date: r.date,
      sortKey: 0,
      type: "Sale Return",
      reference: `Sale Return #${r.id} (refund ${Number(r.refundAmount)}, credit ${Number(r.creditAmount)})`,
      debit: 0,
      credit: Number(r.total),
    });
  }
  for (const p of payments) {
    raw.push({ date: p.date, sortKey: 1, type: "Payment", reference: `Payment #${p.id}`, debit: 0, credit: Number(p.amount) });
  }
  // deterministic chronological sort: date, then sales before payments, then id tie-break by reference
  raw.sort((a, b) => {
    const da = a.date.getTime();
    const db = b.date.getTime();
    if (da !== db) return da - db;
    if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey;
    return a.reference.localeCompare(b.reference);
  });

  let balance = 0;
  const entries: LedgerEntry[] = raw.map((r) => {
    balance = round2(toDecimal(balance).add(toDecimal(r.debit)).sub(toDecimal(r.credit))).toNumber();
    return { date: r.date, type: r.type, reference: r.reference, debit: r.debit, credit: r.credit, balance };
  });

  const opening = 0;
  const closing = balance;
  return { entries, opening, closing };
}

export async function getSupplierLedger(supplierId: number): Promise<{ entries: LedgerEntry[]; opening: number; closing: number }> {
  const purchases = await prisma.purchase.findMany({ where: { supplierId }, orderBy: { date: "asc" } });
  const payments = await prisma.payment.findMany({ where: { supplierId, type: "SUPPLIER" }, orderBy: { date: "asc" } });

  type Raw = { date: Date; sortKey: number; type: string; reference: string; debit: number; credit: number };
  const raw: Raw[] = [];
  for (const p of purchases) {
    raw.push({ date: p.date, sortKey: 0, type: "Purchase", reference: `Purchase #${p.id}`, debit: 0, credit: Number(p.total) });
  }
  for (const p of payments) {
    raw.push({ date: p.date, sortKey: 1, type: "Payment", reference: `Payment #${p.id}`, debit: Number(p.amount), credit: 0 });
  }
  raw.sort((a, b) => {
    const da = a.date.getTime();
    const db = b.date.getTime();
    if (da !== db) return da - db;
    if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey;
    return a.reference.localeCompare(b.reference);
  });

  let balance = 0;
  const entries: LedgerEntry[] = raw.map((r) => {
    balance = round2(toDecimal(balance).add(toDecimal(r.credit)).sub(toDecimal(r.debit))).toNumber();
    return { date: r.date, type: r.type, reference: r.reference, debit: r.debit, credit: r.credit, balance };
  });

  return { entries, opening: 0, closing: balance };
}

export async function getPaymentsToday(type: "CUSTOMER" | "SUPPLIER") {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const payments = await prisma.payment.findMany({
    where: { type, date: { gte: start, lte: end } },
  });
  return payments.reduce((sum, p) => sum.add(toDecimal(p.amount)), new Decimal(0));
}

export async function getRecentPayments(limit = 10) {
  return prisma.payment.findMany({
    orderBy: { date: "desc" },
    take: limit,
    include: { customer: true, supplier: true, sale: true, purchase: true, user: true },
  });
}