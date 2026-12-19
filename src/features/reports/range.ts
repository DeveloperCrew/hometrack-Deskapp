import { formatDate } from "@/lib/format";
import { addDays } from "@/lib/invoice-calc";

export type PeriodId = "month" | "last" | "3m" | "6m" | "year" | "all" | "custom";
export const PERIODS: { id: PeriodId; label: string }[] = [
  { id: "month", label: "This month" },
  { id: "last", label: "Last month" },
  { id: "3m", label: "3 months" },
  { id: "6m", label: "6 months" },
  { id: "year", label: "This year" },
  { id: "all", label: "All time" },
  { id: "custom", label: "Custom" },
];

/** `from` is null for "everything up to `to`". Both ends are inclusive ISO dates. */
export interface DateRange { from: string | null; to: string }
export interface CustomRange { from: string; to: string }

const pad = (n: number) => String(n).padStart(2, "0");

/** First day of the month `back` months before the month of `iso`. */
export function monthStart(iso: string, back: number): string {
  const [y, m] = iso.split("-").map(Number);
  const d = new Date(y, m - 1 - back, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-01`;
}

export function periodStart(id: PeriodId, today: string): string | null {
  if (id === "month") return monthStart(today, 0);
  if (id === "last") return monthStart(today, 1);
  if (id === "3m") return monthStart(today, 2);
  if (id === "6m") return monthStart(today, 5);
  if (id === "year") return `${today.slice(0, 4)}-01-01`;
  return null;
}

export function resolveRange(id: PeriodId, today: string, custom?: CustomRange): DateRange {
  if (id === "last") return { from: monthStart(today, 1), to: addDays(monthStart(today, 0), -1) };
  if (id === "custom") {
    const from = custom?.from || null;
    const to = custom?.to || today;
    // A reversed pair is swapped rather than showing an empty report.
    return from && from > to ? { from: to, to: from } : { from, to };
  }
  return { from: periodStart(id, today), to: today };
}

export const inRange = (r: DateRange, iso: string) => (!r.from || iso >= r.from) && iso <= r.to;

export const rangeLabel = (r: DateRange) => `${r.from ? formatDate(r.from) : "Since the beginning"} to ${formatDate(r.to)}`;
