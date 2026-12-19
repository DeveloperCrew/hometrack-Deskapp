import { invoiceTotal } from "@/lib/invoice-calc";
import { grandTotal } from "@/lib/calc";
import { isCurrent, quoteLabel, quoteNo } from "@/lib/quotation";
import type { Invoice } from "@/types/invoice";
import type { Quotation } from "@/types/quotation";

export type Hit =
  | { kind: "quotation"; id: string; quotation: Quotation; title: string; sub: string; amount: number; score: number }
  | { kind: "bill"; id: string; invoice: Invoice; title: string; sub: string; amount: number; score: number };

export const SEARCH_LIMIT = 6;

const norm = (s: string) => s.toLowerCase().trim();
const digits = (s: string) => s.replace(/\D/g, "");

/** Everything about a document that a person might type: number, customer, contact details, item names. */
function haystack(parts: (string | number | undefined)[]): string {
  const text = parts.filter((p) => p !== undefined && p !== "").map((p) => norm(String(p))).join(" ");
  return `${text} ${digits(text)}`;
}

/** Higher is better: an exact number first, then names that start with the query, then anything that contains it. */
function score(query: string, numbers: string[], customer: string): number {
  const q = norm(query);
  if (numbers.some((n) => norm(n) === q)) return 100;
  const c = norm(customer);
  if (c.startsWith(q)) return 60;
  if (c.includes(q)) return 40;
  return 10;
}

/** Every word typed must appear somewhere in the document. A phone number matches with or without spaces. */
const matches = (hay: string, tokens: string[]) => tokens.every((t) => hay.includes(t) || (digits(t).length >= 3 && hay.includes(digits(t))));

export function searchAll(query: string, quotations: Quotation[], invoices: Invoice[]): { quotations: Hit[]; bills: Hit[] } {
  const q = norm(query);
  if (!q) return { quotations: [], bills: [] };
  const tokens = q.split(/\s+/);

  const quoteHits: Hit[] = quotations
    .filter(isCurrent)
    .filter((x) => matches(haystack([quoteLabel(x), quoteNo(x), x.customer, x.phone, x.email, x.address, x.subject, ...x.items.map((i) => i.name)]), tokens))
    .map((x) => ({
      kind: "quotation" as const, id: x.id, quotation: x, title: `${quoteLabel(x)} · ${x.customer}`, sub: x.date,
      amount: grandTotal(x), score: score(q, [quoteLabel(x), quoteNo(x)], x.customer),
    }))
    .sort((a, b) => b.score - a.score || b.quotation.number - a.quotation.number)
    .slice(0, SEARCH_LIMIT);

  const billHits: Hit[] = invoices
    .filter((x) => matches(haystack([`INV-${x.number}`, x.number, x.customer, x.phone, x.email, x.address, x.quotationNumber ? `QT-${x.quotationNumber}` : "", ...x.items.map((i) => i.name)]), tokens))
    .map((x) => ({
      kind: "bill" as const, id: x.id, invoice: x, title: `INV-${x.number} · ${x.customer}`, sub: x.date,
      amount: invoiceTotal(x), score: score(q, [`INV-${x.number}`, String(x.number)], x.customer),
    }))
    .sort((a, b) => b.score - a.score || b.invoice.number - a.invoice.number)
    .slice(0, SEARCH_LIMIT);

  return { quotations: quoteHits, bills: billHits };
}
