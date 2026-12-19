import { DEFAULT_TERMS } from "@/config/company";
import { daysBetween } from "@/lib/invoice-calc";
import type { LineItem, Quotation } from "@/types/quotation";
import type { QuotationDraft } from "./types";

export const STEPS = ["Customer", "Items", "Terms", "Review"];

export const newItem = (): LineItem => ({ id: crypto.randomUUID(), name: "", unitPrice: 0, qty: 1 });

export const emptyDraft = (): QuotationDraft => ({
  customer: "", address: "", phone: "", email: "",
  subject: "CCTV Surveillance System Quotation",
  date: new Date().toISOString().slice(0, 10),
  validDays: 30,
  items: [newItem()],
  discountType: "fixed", discountValue: 0,
  terms: DEFAULT_TERMS.join("\n"),
});

export function isStepValid(step: number, d: QuotationDraft): boolean {
  if (step === 0) return d.customer.trim().length > 0;
  if (step === 1) return d.items.length > 0 && d.items.every((i) => i.name.trim() && i.unitPrice > 0 && i.qty > 0);
  return true;
}

/** Tells the user why Continue is disabled. */
export function stepHint(step: number, d: QuotationDraft): string {
  if (isStepValid(step, d)) return "";
  if (step === 0) return "Add the customer name to continue";
  const n = d.items.filter((i) => !i.name.trim() || i.unitPrice <= 0 || i.qty <= 0).length;
  return `${n} ${n === 1 ? "item needs" : "items need"} a name, price and quantity`;
}

export function draftToQuotation(d: QuotationDraft, number = 0): Quotation {
  const valid = new Date(d.date);
  valid.setDate(valid.getDate() + d.validDays);
  return {
    id: `q-${number}`, number, status: "draft",
    items: d.items, discountType: d.discountType, discountValue: d.discountValue,
    customer: d.customer.trim(), address: d.address.trim(), phone: d.phone.trim(), email: d.email.trim(),
    subject: d.subject.trim(), date: d.date, validUntil: valid.toISOString().slice(0, 10),
    terms: d.terms.split("\n").map((t) => t.trim()).filter(Boolean),
  };
}

/** Opens a saved quotation in the wizard. */
export const quotationToDraft = (q: Quotation): QuotationDraft => ({
  customer: q.customer, address: q.address ?? "", phone: q.phone ?? "", email: q.email ?? "",
  subject: q.subject ?? "", date: q.date, validDays: Math.max(1, daysBetween(q.date, q.validUntil)),
  items: q.items, discountType: q.discountType ?? "fixed", discountValue: q.discountValue ?? 0,
  terms: (q.terms ?? []).join("\n"),
});

/** Only what the wizard edits. Number and status stay as they were. */
export function draftToPatch(d: QuotationDraft) {
  const { id: _id, number: _number, status: _status, ...patch } = draftToQuotation(d);
  return patch;
}

/** Returning customers, newest first, one entry per name. Drives customer autocomplete. */
export const knownCustomers = (past: Quotation[]): Quotation[] =>
  [...new Map([...past].sort((a, b) => b.date.localeCompare(a.date)).map((q) => [q.customer, q])).values()];

export interface KnownItem { name: string; unitPrice: number; unit?: string; costPrice?: number }

/** Every item name used before, with its latest price. Drives item autocomplete. */
export function knownItems(past: Quotation[]): KnownItem[] {
  const byName = new Map<string, KnownItem>();
  for (const q of [...past].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const i of q.items) {
      const name = i.name.trim();
      if (name) byName.set(name.toLowerCase(), { name, unitPrice: i.unitPrice, unit: i.unit, costPrice: i.costPrice });
    }
  }
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
}
