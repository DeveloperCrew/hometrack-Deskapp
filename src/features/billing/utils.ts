import { discountAmount } from "@/lib/calc";
import { formatCurrency, formatShort } from "@/lib/format";
import { addDays, daysBetween, invoiceSubtotal, invoiceTotal, lastPaymentDate, todayIso } from "@/lib/invoice-calc";
import type { Invoice, InvoiceStatus, Payment, PaymentMode } from "@/types/invoice";
import type { DiscountType, LineItem, Quotation } from "@/types/quotation";
import { formatBank, splitLines } from "@/lib/document-options";
import type { AppSettings } from "@/types/settings";
import type { InvoiceEdit } from "@/services/invoice.service";
import type { InvoiceDraft } from "./types";

export const MODES: { id: PaymentMode; label: string; full: string }[] = [
  { id: "cash", label: "Cash", full: "Cash" },
  { id: "upi", label: "UPI", full: "UPI" },
  { id: "bank", label: "Bank", full: "Bank transfer" },
  { id: "cheque", label: "Cheque", full: "Cheque" },
];
export const modeLabel = (m: PaymentMode) => MODES.find((x) => x.id === m)?.full ?? m;

export const DUE_PRESETS = [
  { id: "0", label: "On receipt" },
  { id: "7", label: "7 days" },
  { id: "15", label: "15 days" },
  { id: "30", label: "30 days" },
];

export const DISCOUNT_TYPES: { id: DiscountType; label: string }[] = [{ id: "fixed", label: "₹ Amount" }, { id: "percent", label: "% Percent" }];

export const newItem = (): LineItem => ({ id: crypto.randomUUID(), name: "", unitPrice: 0, qty: 1 });

export const emptyDraft = (): InvoiceDraft => {
  const date = todayIso();
  return {
    customer: "", address: "", phone: "", email: "",
    date, dueDate: addDays(date, 7),
    items: [newItem()], discount: 0, discountType: "fixed",
    advance: 0, advanceMode: "upi", paymentDetails: "", notes: "", terms: "",
  };
};

/** Layers the due days, bank details and terms saved in Settings over a draft. */
export const applyDefaults = (d: InvoiceDraft, s: AppSettings): InvoiceDraft => ({
  ...d, dueDate: addDays(d.date, s.defaults.invoiceDueDays), paymentDetails: formatBank(s.bank) || d.paymentDetails, terms: s.defaults.invoiceTerms,
});

/** Copies what the quotation already says. Everything stays editable. */
export const fromQuotation = (q: Quotation): Partial<InvoiceDraft> => ({
  customer: q.customer, address: q.address ?? "", phone: q.phone ?? "", email: q.email ?? "",
  quotationId: q.id, quotationNumber: q.number,
  ...(q.discountType === "percent" ? { discountType: "percent" as const, discount: q.discountValue ?? 0 } : { discountType: "fixed" as const, discount: discountAmount(q) }),
  items: q.items.map((i) => ({ ...i, id: crypto.randomUUID() })),
});

const round2 = (n: number) => Math.round(n * 100) / 100;

/** The ₹ taken off: the amount typed, or the percent typed worked out on the items as they stand now. */
export const draftDiscount = (d: InvoiceDraft): number =>
  d.discountType === "percent" ? round2((invoiceSubtotal({ items: d.items }) * Math.min(Math.max(0, d.discount), 100)) / 100) : Math.max(0, d.discount);

export function draftToInvoice(d: InvoiceDraft): Omit<Invoice, "id" | "number"> {
  const base = {
    customer: d.customer.trim(), address: d.address.trim(), phone: d.phone.trim(), email: d.email.trim(),
    quotationId: d.quotationId, quotationNumber: d.quotationNumber,
    date: d.date, dueDate: d.dueDate, discount: draftDiscount(d), discountPercent: d.discountType === "percent" ? Math.min(Math.max(0, d.discount), 100) : undefined,
    items: d.items.map((i) => ({ ...i, name: i.name.trim(), unit: i.unit?.trim() || undefined })),
    paymentDetails: d.paymentDetails.trim() || undefined, notes: d.notes.trim() || undefined,
    terms: splitLines(d.terms).length ? splitLines(d.terms) : undefined,
  };
  const total = invoiceTotal(base);
  const payments: Payment[] =
    d.advance > 0 ? [{ id: "adv-1", date: d.date, amount: Math.min(d.advance, total), mode: d.advanceMode, note: "Advance" }] : [];
  return { ...base, payments };
}

/** Opens a saved bill in the form. Payments are not part of the draft: they are managed from the bill itself. */
export const invoiceToDraft = (i: Invoice): InvoiceDraft => ({
  customer: i.customer, address: i.address ?? "", phone: i.phone ?? "", email: i.email ?? "",
  quotationId: i.quotationId, quotationNumber: i.quotationNumber,
  date: i.date, dueDate: i.dueDate, items: i.items,
  discountType: i.discountPercent !== undefined ? "percent" : "fixed", discount: i.discountPercent ?? i.discount,
  advance: 0, advanceMode: "upi", paymentDetails: i.paymentDetails ?? "", notes: i.notes ?? "", terms: (i.terms ?? []).join("\n"),
});

/** Only what the form edits. */
export function draftToEdit(d: InvoiceDraft): InvoiceEdit {
  const { customer, address, phone, email, date, dueDate, items, discount, discountPercent, paymentDetails, notes, terms } = draftToInvoice(d);
  return { customer, address, phone, email, date, dueDate, items, discount, discountPercent, paymentDetails, notes, terms };
}

/** The first thing stopping the invoice from being saved, in words. Empty when it is ready. `paid` is what a saved bill has already received. */
export function draftIssue(d: InvoiceDraft, paid = 0): string {
  if (!d.customer.trim()) return "Add the customer name to continue";
  const bad = d.items.filter((i) => !i.name.trim() || i.unitPrice <= 0 || i.qty <= 0).length;
  if (bad) return `${bad} ${bad === 1 ? "item needs" : "items need"} a name, price and quantity`;
  if (d.dueDate < d.date) return "The due date is before the invoice date";
  if (d.advance > invoiceTotal(draftToInvoice(d))) return "The advance is more than the invoice total";
  if (paid > 0 && invoiceTotal(draftToInvoice(d)) < paid) return `The total is less than the ${formatCurrency(paid)} already received`;
  return "";
}

/** Short "when" line for a bill: how late, when due, or when it was settled. */
export function dueNote(i: Invoice, status: InvoiceStatus, today: string) {
  if (status === "cancelled") return { text: i.cancelledAt ? `Cancelled ${formatShort(i.cancelledAt)}` : "Cancelled", late: false };
  if (status === "paid") {
    const last = lastPaymentDate(i);
    return { text: last ? `Settled ${formatShort(last)}` : "Settled", late: false };
  }
  const days = daysBetween(today, i.dueDate);
  if (days < 0) return { text: `${-days} ${days === -1 ? "day" : "days"} late`, late: true };
  if (days === 0) return { text: "Due today", late: false };
  return { text: `In ${days} ${days === 1 ? "day" : "days"}`, late: false };
}
