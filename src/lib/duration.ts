import { addDays, todayIso } from "@/lib/invoice-calc";
import { formatDate } from "@/lib/format";

export type DurationId = "all" | "week" | "month" | "year" | "custom";
export const DURATIONS: { id: DurationId; label: string }[] = [
  { id: "all", label: "All time" },
  { id: "week", label: "Weekly" },
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly" },
  { id: "custom", label: "Custom" },
];

/** Inclusive ISO dates. A null end is open: no limit on that side. */
export interface Span { from: string | null; to: string | null }
export interface CustomSpan { from: string; to: string }

const pad = (n: number) => String(n).padStart(2, "0");

/** Weekly = Monday to Sunday of the current week, monthly and yearly = the current calendar month and year. */
export function resolveDuration(id: DurationId, today: string, custom: CustomSpan): Span {
  const [y, m] = today.split("-").map(Number);
  if (id === "week") {
    const monday = addDays(today, -((new Date(`${today}T00:00:00`).getDay() + 6) % 7));
    return { from: monday, to: addDays(monday, 6) };
  }
  if (id === "month") return { from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-${pad(new Date(y, m, 0).getDate())}` };
  if (id === "year") return { from: `${y}-01-01`, to: `${y}-12-31` };
  if (id === "custom") {
    const from = custom.from || null;
    const to = custom.to || null;
    // A reversed pair is swapped rather than showing nothing.
    return from && to && from > to ? { from: to, to: from } : { from, to };
  }
  return { from: null, to: null };
}

export const inSpan = (s: Span, iso: string) => (!s.from || iso >= s.from) && (!s.to || iso <= s.to);

export function spanCaption(id: DurationId, s: Span): string {
  if (id === "all" || (!s.from && !s.to)) return "";
  if (s.from && s.to) return `${formatDate(s.from)} to ${formatDate(s.to)}`;
  return s.from ? `From ${formatDate(s.from)}` : `Up to ${formatDate(s.to as string)}`;
}

export const monthStartIso = (today: string) => `${today.slice(0, 7)}-01`;
export { todayIso };
