import type { LineItem, Quotation } from "@/types/quotation";

const r2 = (n: number) => Math.round(n * 100) / 100;

export const subtotal = (q: Pick<Quotation, "items">) => q.items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);

/** Percent or flat discount, never more than the subtotal and never negative. */
export const discountAmount = (q: Pick<Quotation, "items" | "discountType" | "discountValue">) => {
  const sub = subtotal(q);
  const v = Math.max(0, q.discountValue ?? 0);
  const raw = q.discountType === "percent" ? (sub * Math.min(v, 100)) / 100 : v;
  return r2(Math.min(raw, sub));
};

/** Subtotal minus discount: what the customer pays. */
export const taxableAmount = (q: Pick<Quotation, "items" | "discountType" | "discountValue">) => r2(subtotal(q) - discountAmount(q));
export const grandTotal = (q: Pick<Quotation, "items" | "discountType" | "discountValue">) => taxableAmount(q);

const hasCost = (i: LineItem) => i.costPrice !== undefined && i.costPrice >= 0;

/**
 * Private margin figures. Only meaningful once every item has a buying price,
 * so `missing` says how many are still blank. Never rendered on the customer copy.
 */
export function profitOf(q: Pick<Quotation, "items" | "discountType" | "discountValue">) {
  const cost = r2(q.items.reduce((s, i) => s + (hasCost(i) ? (i.costPrice as number) * i.qty : 0), 0));
  const income = taxableAmount(q);
  const profit = r2(income - cost);
  return {
    tracked: q.items.some(hasCost),
    missing: q.items.filter((i) => !hasCost(i)).length,
    cost, income, profit,
    margin: income > 0 ? Math.round((profit / income) * 1000) / 10 : 0,
  };
}
