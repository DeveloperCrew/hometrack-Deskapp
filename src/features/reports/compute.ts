import { grandTotal } from "@/lib/calc";
import { isCurrent } from "@/lib/quotation";
import { amountPaid, balanceDue, daysBetween, invoiceDiscount, invoiceStatus, invoiceSubtotal, invoiceTotal } from "@/lib/invoice-calc";
import type { Invoice, PaymentMode } from "@/types/invoice";
import type { Quotation, QuotationStatus } from "@/types/quotation";
import { monthStart, resolveRange, type DateRange, type PeriodId } from "./range";

export { PERIODS, periodStart, resolveRange, inRange } from "./range";
export type { PeriodId, DateRange } from "./range";

const sum = (list: number[]) => list.reduce((s, n) => s + n, 0);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export interface MonthBar { key: string; label: string; invoiced: number; received: number; current: boolean }

export const AGEING = [
  { id: "ok", label: "Not yet due" },
  { id: "d15", label: "1 to 15 days late" },
  { id: "d30", label: "16 to 30 days late" },
  { id: "d30p", label: "Over 30 days late" },
] as const;
export type AgeingId = (typeof AGEING)[number]["id"];

export const ageingOf = (daysLate: number): AgeingId => (daysLate <= 0 ? "ok" : daysLate <= 15 ? "d15" : daysLate <= 30 ? "d30" : "d30p");

export function buildReport(allInvoices: Invoice[], allQuotes: Quotation[], period: PeriodId | DateRange, today: string) {
  const invoices = allInvoices.filter((i) => !i.cancelledAt);
  const quotes = allQuotes.filter(isCurrent);
  const { from, to } = typeof period === "string" ? resolveRange(period, today) : period;
  const inRange = (iso: string) => (!from || iso >= from) && iso <= to;

  // Invoiced and received inside the period
  const raised = invoices.filter((i) => inRange(i.date));
  const payments = invoices.flatMap((i) => i.payments).filter((p) => inRange(p.date));
  const invoiced = sum(raised.map(invoiceTotal));
  const received = sum(payments.map((p) => p.amount));

  // Month-by-month bars. Always at least six months so the shape is readable.
  const earliest = invoices.map((i) => i.date).sort()[0] ?? today;
  const monthsBetween = (a: string, b: string) => (Number(b.slice(0, 4)) - Number(a.slice(0, 4))) * 12 + Number(b.slice(5, 7)) - Number(a.slice(5, 7)) + 1;
  const span = from ? monthsBetween(from, to) : Math.min(12, monthsBetween(earliest, to));
  const count = Math.max(6, Math.min(24, span));
  const months: MonthBar[] = Array.from({ length: count }, (_, n) => {
    const start = monthStart(to, count - 1 - n);
    const key = start.slice(0, 7);
    return {
      key, label: MONTHS[Number(key.slice(5, 7)) - 1], current: key === today.slice(0, 7),
      invoiced: sum(invoices.filter((i) => i.date.startsWith(key)).map(invoiceTotal)),
      received: sum(invoices.flatMap((i) => i.payments).filter((p) => p.date.startsWith(key)).map((p) => p.amount)),
    };
  });

  // Money still to collect, as of today (not limited to the period)
  const open = invoices.filter((i) => balanceDue(i) > 0);
  const ageing = AGEING.map((b) => {
    const list = open.filter((i) => ageingOf(daysBetween(i.dueDate, today)) === b.id);
    return { ...b, count: list.length, amount: sum(list.map(balanceDue)) };
  });
  const oldest = [...open].filter((i) => i.dueDate < today).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  const toCollect = sum(open.map(balanceDue));
  const overdue = sum(open.filter((i) => i.dueDate < today).map(balanceDue));

  // Customers in the period
  const byCustomer = new Map<string, { name: string; invoiced: number; received: number }>();
  for (const i of raised) {
    const row = byCustomer.get(i.customer) ?? { name: i.customer, invoiced: 0, received: 0 };
    row.invoiced += invoiceTotal(i);
    row.received += amountPaid(i);
    byCustomer.set(i.customer, row);
  }
  const customers = [...byCustomer.values()].sort((a, b) => b.invoiced - a.invoiced);

  // Quotations in the period
  const quoted = quotes.filter((q) => inRange(q.date));
  const stat = (s: QuotationStatus) => {
    const list = quoted.filter((q) => q.status === s);
    return { count: list.length, value: sum(list.map(grandTotal)) };
  };
  const funnel = (["accepted", "sent", "draft", "rejected", "expired"] as const).map((s) => ({ status: s, ...stat(s) }));
  const won = stat("accepted").count;
  const decided = won + stat("rejected").count;
  const uninvoiced = quotes.filter((q) => q.status === "accepted" && !invoices.some((i) => i.quotationId === q.id));

  // How the money arrived
  const modes = (["upi", "bank", "cash", "cheque"] as PaymentMode[]).map((mode) => ({
    mode, amount: sum(payments.filter((p) => p.mode === mode).map((p) => p.amount)), count: payments.filter((p) => p.mode === mode).length,
  }));

  return {
    from, to, raised, invoiced, received, paymentCount: payments.length, months,
    toCollect, overdue, ageing, oldest, openCount: open.length,
    customers, funnel, quotedCount: quoted.length, winRate: decided ? Math.round((won / decided) * 100) : null, won, decided,
    uninvoiced: { count: uninvoiced.length, value: sum(uninvoiced.map(grandTotal)) },
    modes,
  };
}

export type Report = ReturnType<typeof buildReport>;

const cell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

/** One row per invoice. Opens cleanly in Excel and Google Sheets. */
export function invoicesToCsv(list: Invoice[], today: string): string {
  const head = ["Invoice", "Date", "Due date", "Customer", "Subtotal", "Discount", "Total", "Received", "Balance", "Status"];
  const rows = [...list].sort((a, b) => a.number - b.number).map((i) => [
    `INV-${i.number}`, i.date, i.dueDate, i.customer, invoiceSubtotal(i), invoiceDiscount(i),
    invoiceTotal(i), amountPaid(i), balanceDue(i), invoiceStatus(i, today),
  ]);
  return "\uFEFF" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
}
