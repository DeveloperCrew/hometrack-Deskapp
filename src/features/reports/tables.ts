import { grandTotal } from "@/lib/calc";
import { formatCurrency } from "@/lib/format";
import { amountPaid, balanceDue, daysBetween, invoiceDiscount, invoiceStatus, invoiceSubtotal, invoiceTotal } from "@/lib/invoice-calc";
import { isCurrent, quoteLabel } from "@/lib/quotation";
import { INVOICE_STATUS_LABEL } from "@/features/billing/components/InvoiceStatusBadge";
import { modeLabel } from "@/features/billing/utils";
import { invoiceHref, quotationHref } from "@/lib/links";
import { statusLabel } from "@/components/ui/StatusMenu";
import type { Invoice, InvoiceStatus, PaymentMode } from "@/types/invoice";
import type { Quotation, QuotationStatus } from "@/types/quotation";
import { AGEING, ageingOf, type AgeingId } from "./compute";
import { inRange, type DateRange } from "./range";

export type DetailTab = "quotation" | "billing" | "collection" | "outstanding";
export type Kind = "text" | "money" | "date" | "int";
export type Cell = string | number;
export interface Col { label: string; kind: Kind }
export interface Row {
  id: string;
  cells: Cell[];
  href?: string;
  tone?: "late" | "muted";
  /** false = listed, but left out of the totals (cancelled bills). */
  counted?: boolean;
}
export interface Stat { label: string; value: string; note?: string; late?: boolean }
export interface DetailReport {
  id: DetailTab;
  title: string;
  columns: Col[];
  rows: Row[];
  totals: Cell[];
  stats: Stat[];
  empty: string;
  note?: string;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const sum = (list: number[]) => r2(list.reduce((s, n) => s + n, 0));
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function totalsRow(columns: Col[], rows: Row[], noun: string): Cell[] {
  const counted = rows.filter((r) => r.counted !== false);
  return columns.map((c, n) =>
    n === 0 ? `Total (${plural(counted.length, noun)})` : c.kind === "money" ? sum(counted.map((r) => Number(r.cells[n]))) : "",
  );
}

/* ---------- Quotation report ---------- */

export const quotationReport = (quotes: Quotation[], invoices: Invoice[], range: DateRange, status: QuotationStatus | "all"): DetailReport => {
  const live = invoices.filter((i) => !i.cancelledAt);
  const list = quotes
    .filter(isCurrent)
    .filter((q) => inRange(range, q.date) && (status === "all" || q.status === status))
    .sort((a, b) => b.date.localeCompare(a.date) || b.number - a.number);

  const columns: Col[] = [
    { label: "Quotation", kind: "text" }, { label: "Date", kind: "date" }, { label: "Valid until", kind: "date" },
    { label: "Customer", kind: "text" }, { label: "Subject", kind: "text" }, { label: "Items", kind: "int" },
    { label: "Amount", kind: "money" }, { label: "Status", kind: "text" }, { label: "Billed as", kind: "text" },
  ];
  const rows: Row[] = list.map((q) => {
    const bill = live.find((i) => i.quotationId === q.id);
    return {
      id: q.id, href: quotationHref(q.id),
      cells: [quoteLabel(q), q.date, q.validUntil, q.customer, q.subject ?? "", q.items.length, grandTotal(q), statusLabel(q.status), bill ? `INV-${bill.number}` : q.status === "accepted" ? "Not billed yet" : ""],
    };
  });
  const value = (s: QuotationStatus) => sum(list.filter((q) => q.status === s).map(grandTotal));
  const count = (s: QuotationStatus) => list.filter((q) => q.status === s).length;
  const decided = count("accepted") + count("rejected");

  return {
    id: "quotation", title: "Quotation report", columns, rows,
    totals: totalsRow(columns, rows, "quotation"),
    stats: [
      { label: "Quoted", value: formatCurrency(sum(list.map(grandTotal))), note: plural(list.length, "quotation") },
      { label: "Accepted", value: formatCurrency(value("accepted")), note: plural(count("accepted"), "quotation") },
      { label: "Waiting for reply", value: formatCurrency(value("sent")), note: plural(count("sent"), "quotation") },
      { label: "Win rate", value: decided ? `${Math.round((count("accepted") / decided) * 100)}%` : "None yet", note: decided ? `${count("accepted")} of ${decided} decided` : "No accepted or rejected quotations" },
    ],
    empty: "No quotations match these dates and status.",
    note: "Only the latest version of each quotation is listed.",
  };
};

/* ---------- Billing report ---------- */

export const billingReport = (invoices: Invoice[], range: DateRange, status: InvoiceStatus | "all", today: string): DetailReport => {
  const list = invoices
    .filter((i) => inRange(range, i.date) && (status === "all" || invoiceStatus(i, today) === status))
    .sort((a, b) => b.date.localeCompare(a.date) || b.number - a.number);

  const columns: Col[] = [
    { label: "Invoice", kind: "text" }, { label: "Date", kind: "date" }, { label: "Due date", kind: "date" },
    { label: "Customer", kind: "text" }, { label: "Quotation", kind: "text" }, { label: "Subtotal", kind: "money" },
    { label: "Discount", kind: "money" }, { label: "Total", kind: "money" }, { label: "Received", kind: "money" },
    { label: "Balance", kind: "money" }, { label: "Status", kind: "text" },
  ];
  const rows: Row[] = list.map((i) => {
    const st = invoiceStatus(i, today);
    return {
      id: i.id, href: invoiceHref(i.id), counted: st !== "cancelled",
      tone: st === "cancelled" ? "muted" : st === "overdue" ? "late" : undefined,
      cells: [
        `INV-${i.number}`, i.date, i.dueDate, i.customer, i.quotationNumber ? `QT-${i.quotationNumber}` : "",
        invoiceSubtotal(i), invoiceDiscount(i), invoiceTotal(i), amountPaid(i), balanceDue(i), INVOICE_STATUS_LABEL[st],
      ],
    };
  });
  const counted = list.filter((i) => !i.cancelledAt);
  const cancelled = list.length - counted.length;

  return {
    id: "billing", title: "Billing report", columns, rows,
    totals: totalsRow(columns, rows, "invoice"),
    stats: [
      { label: "Invoiced", value: formatCurrency(sum(counted.map(invoiceTotal))), note: plural(counted.length, "invoice") },
      { label: "Received so far", value: formatCurrency(sum(counted.map(amountPaid))), note: "against these invoices" },
      { label: "Balance", value: formatCurrency(sum(counted.map(balanceDue))), note: "still to collect" },
      { label: "Discount given", value: formatCurrency(sum(counted.map(invoiceDiscount))) },
    ],
    empty: "No invoices match these dates and status.",
    note: cancelled > 0 ? `${plural(cancelled, "cancelled bill")} listed in grey and not counted in the totals.` : undefined,
  };
};

/* ---------- Collection report ---------- */

export const collectionReport = (invoices: Invoice[], range: DateRange, mode: PaymentMode | "all"): DetailReport => {
  const list = invoices
    .filter((i) => !i.cancelledAt)
    .flatMap((i) => i.payments.map((p) => ({ i, p })))
    .filter(({ p }) => inRange(range, p.date) && (mode === "all" || p.mode === mode))
    .sort((a, b) => b.p.date.localeCompare(a.p.date) || (b.p.receiptNo ?? 0) - (a.p.receiptNo ?? 0));

  const columns: Col[] = [
    { label: "Receipt", kind: "text" }, { label: "Date", kind: "date" }, { label: "Invoice", kind: "text" },
    { label: "Customer", kind: "text" }, { label: "Mode", kind: "text" }, { label: "Reference", kind: "text" }, { label: "Amount", kind: "money" },
  ];
  const rows: Row[] = list.map(({ i, p }) => ({
    id: `${i.id}:${p.id}`,
    href: invoiceHref(i.id),
    cells: [p.receiptNo ? `REC-${p.receiptNo}` : "", p.date, `INV-${i.number}`, i.customer, modeLabel(p.mode), p.note ?? "", p.amount],
  }));
  const modes = (["upi", "bank", "cash", "cheque"] as PaymentMode[])
    .map((m) => ({ m, amount: sum(list.filter(({ p }) => p.mode === m).map(({ p }) => p.amount)), n: list.filter(({ p }) => p.mode === m).length }))
    .filter((x) => x.amount > 0).sort((a, b) => b.amount - a.amount);

  return {
    id: "collection", title: "Collection report", columns, rows,
    totals: totalsRow(columns, rows, "payment"),
    stats: [
      { label: "Collected", value: formatCurrency(sum(list.map(({ p }) => p.amount))), note: plural(list.length, "payment") },
      ...modes.slice(0, 3).map((x) => ({ label: modeLabel(x.m), value: formatCurrency(x.amount), note: plural(x.n, "payment") })),
    ],
    empty: "No payments were recorded in these dates.",
    note: "Payments on cancelled bills are not included.",
  };
};

/* ---------- Outstanding report ---------- */

/**
 * A snapshot: what customers still owed on `asOf`. Payments made after that day are
 * ignored and bills cancelled after it still count, so the figure matches that day's books.
 */
export const outstandingReport = (invoices: Invoice[], asOf: string, bucket: AgeingId | "all"): DetailReport => {
  const open = invoices
    .filter((i) => i.date <= asOf && (!i.cancelledAt || i.cancelledAt > asOf))
    .map((i) => {
      const received = sum(i.payments.filter((p) => p.date <= asOf).map((p) => p.amount));
      const late = daysBetween(i.dueDate, asOf);
      return { i, received, balance: Math.max(0, r2(invoiceTotal(i) - received)), late, bucket: ageingOf(late) };
    })
    .filter((x) => x.balance > 0)
    .sort((a, b) => a.i.dueDate.localeCompare(b.i.dueDate) || a.i.number - b.i.number);
  const list = open.filter((x) => bucket === "all" || x.bucket === bucket);

  const columns: Col[] = [
    { label: "Invoice", kind: "text" }, { label: "Customer", kind: "text" }, { label: "Phone", kind: "text" },
    { label: "Invoice date", kind: "date" }, { label: "Due date", kind: "date" }, { label: "Total", kind: "money" },
    { label: "Received", kind: "money" }, { label: "Balance", kind: "money" }, { label: "Days late", kind: "int" }, { label: "Ageing", kind: "text" },
  ];
  const rows: Row[] = list.map((x) => ({
    id: x.i.id, href: invoiceHref(x.i.id, { pay: true }), tone: x.late > 0 ? "late" : undefined,
    cells: [
      `INV-${x.i.number}`, x.i.customer, x.i.phone ?? "", x.i.date, x.i.dueDate, invoiceTotal(x.i), x.received, x.balance,
      Math.max(0, x.late), AGEING.find((b) => b.id === x.bucket)?.label ?? "",
    ],
  }));
  const overdue = list.filter((x) => x.late > 0);
  const oldest = overdue[0];

  return {
    id: "outstanding", title: "Outstanding report", columns, rows,
    totals: totalsRow(columns, rows, "invoice"),
    stats: [
      { label: "Outstanding", value: formatCurrency(sum(list.map((x) => x.balance))), note: plural(list.length, "invoice") },
      { label: "Overdue", value: formatCurrency(sum(overdue.map((x) => x.balance))), note: plural(overdue.length, "invoice"), late: overdue.length > 0 },
      { label: "Not yet due", value: formatCurrency(sum(list.filter((x) => x.late <= 0).map((x) => x.balance))) },
      { label: "Oldest unpaid", value: oldest ? `INV-${oldest.i.number}` : "None", note: oldest ? `${oldest.i.customer}, ${plural(oldest.late, "day")} late` : "Nothing is overdue", late: !!oldest },
    ],
    empty: "Nothing is outstanding on this date.",
    note: "A snapshot as on the end date. The start date is not used, so old unpaid bills are never hidden.",
  };
};

/** The report cut down to ticked rows, with its own totals line, for "Export selected". */
export function selectionReport(r: DetailReport, ids: string[]): DetailReport {
  const rows = r.rows.filter((x) => ids.includes(x.id));
  const counted = rows.filter((x) => x.counted !== false);
  const totals = r.columns.map((c, n) =>
    n === 0 ? `Total (${counted.length} selected)` : c.kind === "money" ? sum(counted.map((x) => Number(x.cells[n]))) : "");
  return { ...r, rows, totals };
}

/* ---------- CSV ---------- */

/** Text that starts with = + - @ would run as a formula in Excel, so it is prefixed with an apostrophe. */
const csvCell = (v: Cell) => {
  const t = typeof v === "string" && /^[=+\-@]/.test(v) ? `'${v}` : String(v);
  return `"${t.replace(/"/g, '""')}"`;
};

/** Exactly what is on screen: same filters, same rows, plus the totals line. Dates stay ISO, money stays numeric. */
export function reportToCsv(r: DetailReport): string {
  const lines: Cell[][] = [r.columns.map((c) => c.label), ...r.rows.map((x) => x.cells)];
  if (r.rows.length > 0) lines.push(r.totals);
  return "\uFEFF" + lines.map((l) => l.map(csvCell).join(",")).join("\r\n");
}
