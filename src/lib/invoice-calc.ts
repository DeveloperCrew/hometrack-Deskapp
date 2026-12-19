import type { Invoice, InvoiceStatus } from "@/types/invoice";

const r2 = (n: number) => Math.round(n * 100) / 100;
const pad = (n: number) => String(n).padStart(2, "0");
const isoOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const at = (iso: string) => new Date(`${iso}T00:00:00`);

/** Local calendar dates, so "today" matches the wall clock in India. */
export const todayIso = () => isoOf(new Date());
export const addDays = (iso: string, n: number) => {
  const d = at(iso);
  d.setDate(d.getDate() + n);
  return isoOf(d);
};
export const daysBetween = (from: string, to: string) => Math.round((at(to).getTime() - at(from).getTime()) / 86_400_000);

type Priced = Pick<Invoice, "items" | "discount" | "payments" | "cancelledAt">;

export const invoiceSubtotal = (i: Pick<Invoice, "items">) => r2(i.items.reduce((s, x) => s + x.unitPrice * x.qty, 0));
export const invoiceDiscount = (i: Pick<Invoice, "items" | "discount">) => Math.min(Math.max(0, i.discount), invoiceSubtotal(i));
export const invoiceTotal = (i: Pick<Invoice, "items" | "discount">) => r2(invoiceSubtotal(i) - invoiceDiscount(i));
export const amountPaid = (i: Pick<Invoice, "payments">) => r2(i.payments.reduce((s, p) => s + p.amount, 0));
/** A cancelled bill owes nothing. */
export const balanceDue = (i: Priced) => (i.cancelledAt ? 0 : Math.max(0, r2(invoiceTotal(i) - amountPaid(i))));
export const lastPaymentDate = (i: Pick<Invoice, "payments">) =>
  i.payments.reduce<string | undefined>((latest, p) => (!latest || p.date > latest ? p.date : latest), undefined);

export function invoiceStatus(i: Invoice, today = todayIso()): InvoiceStatus {
  if (i.cancelledAt) return "cancelled";
  if (balanceDue(i) <= 0) return "paid";
  if (i.dueDate < today) return "overdue";
  return amountPaid(i) > 0 ? "partial" : "unpaid";
}
