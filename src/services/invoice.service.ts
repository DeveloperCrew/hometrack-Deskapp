import { SEED_INVOICES } from "@/data/invoice-seed";
import { formatCurrency } from "@/lib/format";
import { amountPaid, balanceDue, invoiceTotal, todayIso } from "@/lib/invoice-calc";
import { foldInvoiceGst } from "@/lib/legacy";
import { readStorage, writeStorage } from "@/lib/storage";
import type { Invoice, Payment } from "@/types/invoice";

const KEY = "invoices";
const RECEIPT_KEY = "receipt-seq";

/** Thrown when a quotation already has a bill. */
export class DuplicateBillError extends Error {
  constructor(public billNumber: number) {
    super(`This quotation was already billed as INV-${billNumber}.`);
  }
}

/** The parts of a bill that can be edited by hand. */
export type InvoiceEdit = Pick<Invoice, "customer" | "address" | "phone" | "email" | "date" | "dueDate" | "items" | "discount" | "discountPercent" | "paymentDetails" | "notes" | "terms">;

const log = (i: Invoice, text: string): Invoice => ({ ...i, activity: [...(i.activity ?? []), { at: new Date().toISOString(), text }] });
const live = (i: Invoice) => !i.cancelledAt;

/** Highest receipt number handed out so far, even if that payment was later removed. */
const lastReceipt = (all: Invoice[]) => Math.max(readStorage<number>(RECEIPT_KEY) ?? 0, ...all.flatMap((i) => i.payments.map((p) => p.receiptNo ?? 0)));

/** Numbers any payment that has no receipt yet, oldest first. Older data gets receipts the first time it loads. */
function numberReceipts(all: Invoice[]): { list: Invoice[]; changed: boolean } {
  const missing = all
    .flatMap((i) => i.payments.map((p, n) => ({ id: i.id, pid: p.id, key: `${p.date}-${String(i.number).padStart(6, "0")}-${n}`, has: p.receiptNo !== undefined })))
    .filter((x) => !x.has)
    .sort((a, b) => a.key.localeCompare(b.key));
  if (missing.length === 0) return { list: all, changed: false };
  let seq = lastReceipt(all);
  const assigned = new Map(missing.map((m) => [`${m.id}:${m.pid}`, ++seq]));
  writeStorage(RECEIPT_KEY, seq);
  return { list: all.map((i) => ({ ...i, payments: i.payments.map((p) => (p.receiptNo === undefined ? { ...p, receiptNo: assigned.get(`${i.id}:${p.id}`) } : p)) })), changed: true };
}

async function list(): Promise<Invoice[]> {
  const stored = readStorage<Invoice[]>(KEY);
  const folded = (stored ?? SEED_INVOICES).map(foldInvoiceGst);
  const { list: numbered, changed } = numberReceipts(folded.map((f) => f.value));
  if (!stored || changed || folded.some((f) => f.changed)) writeStorage(KEY, numbered);
  return numbered;
}

async function patch(id: string, change: (i: Invoice) => Invoice): Promise<Invoice> {
  const all = await list();
  const found = all.find((i) => i.id === id);
  if (!found) throw new Error("Invoice not found");
  const updated = change(found);
  writeStorage(KEY, all.map((i) => (i.id === id ? updated : i)));
  return updated;
}

/**
 * Data access for invoices. Backed by localStorage for now;
 * replace the bodies with Firebase calls without touching consumers.
 */
export const invoiceService = {
  list,

  /** The live bill raised from a quotation, if any. A cancelled bill frees the quotation to be billed again. */
  async findByQuotation(quotationId: string): Promise<Invoice | null> {
    return (await list()).find((i) => i.quotationId === quotationId && live(i)) ?? null;
  },

  async get(id: string): Promise<Invoice | null> {
    return (await list()).find((i) => i.id === id) ?? null;
  },

  async create(input: Omit<Invoice, "id" | "number">): Promise<Invoice> {
    const all = await list();
    // One quotation becomes one bill. Guards double clicks, a second tab, or an old link.
    const existing = input.quotationId ? all.find((i) => i.quotationId === input.quotationId && live(i)) : undefined;
    if (existing) throw new DuplicateBillError(existing.number);
    const number = Math.max(0, ...all.map((i) => i.number)) + 1;
    let seq = lastReceipt(all);
    const payments = input.payments.map((p) => ({ ...p, receiptNo: p.receiptNo ?? ++seq }));
    writeStorage(RECEIPT_KEY, seq);
    const made = log({ ...input, id: `inv-${number}`, number, payments }, input.quotationNumber ? `Bill created from QT-${input.quotationNumber}` : "Bill created");
    const created = payments.reduce((inv, p) => log(inv, `${formatCurrency(p.amount)} advance received (REC-${p.receiptNo})`), made);
    writeStorage(KEY, [created, ...all]);
    return created;
  },

  /** Changes what the bill says. Payments, number and quotation link stay as they are. */
  update: (id: string, edit: InvoiceEdit) =>
    patch(id, (i) => {
      if (i.cancelledAt) throw new Error("This bill is cancelled, so it cannot be edited.");
      const paid = amountPaid(i);
      if (invoiceTotal(edit) < paid) throw new Error(`The total cannot be less than the ${formatCurrency(paid)} already received.`);
      return log({ ...i, ...edit }, "Bill edited");
    }),

  async addPayment(id: string, payment: Omit<Payment, "id" | "receiptNo">): Promise<Invoice> {
    const all = await list();
    const receiptNo = lastReceipt(all) + 1;
    const updated = await patch(id, (i) => {
      if (i.cancelledAt) throw new Error("This bill is cancelled, so it cannot take payments.");
      if (payment.amount <= 0) throw new Error("The amount must be more than zero.");
      if (payment.amount > balanceDue(i)) throw new Error(`That is more than the ${formatCurrency(balanceDue(i))} still due.`);
      return log({ ...i, payments: [...i.payments, { ...payment, id: crypto.randomUUID(), receiptNo }] }, `${formatCurrency(payment.amount)} received (REC-${receiptNo})`);
    });
    writeStorage(RECEIPT_KEY, receiptNo);
    return updated;
  },

  removePayment: (id: string, paymentId: string) =>
    patch(id, (i) => {
      if (i.cancelledAt) throw new Error("This bill is cancelled.");
      const gone = i.payments.find((p) => p.id === paymentId);
      return log({ ...i, payments: i.payments.filter((p) => p.id !== paymentId) }, gone ? `Payment of ${formatCurrency(gone.amount)} removed (REC-${gone.receiptNo})` : "Payment removed");
    }),

  /** Cancels a bill. It stays on record with its payments, but leaves every total. */
  cancel: (id: string, reason: string) =>
    patch(id, (i) => {
      if (i.cancelledAt) throw new Error("This bill is already cancelled.");
      const paid = amountPaid(i);
      const why = reason.trim();
      return log({ ...i, cancelledAt: todayIso(), cancelReason: why || undefined }, `Bill cancelled${why ? `: ${why}` : ""}${paid > 0 ? `. ${formatCurrency(paid)} received is to be refunded` : ""}`);
    }),
};

