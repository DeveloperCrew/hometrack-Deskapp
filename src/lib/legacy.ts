import type { Invoice } from "@/types/invoice";
import type { LineItem, Quotation } from "@/types/quotation";

const r2 = (n: number) => Math.round(n * 100) / 100;

type WithGst = { gstRate?: number };

/**
 * GST has been removed. Saved documents that carried a rate get it folded into the item prices
 * (and a flat discount), so the total on every issued quotation and bill stays exactly as it was.
 */
const scale = (items: LineItem[], k: number): LineItem[] => items.map((i) => ({ ...i, unitPrice: r2(i.unitPrice * k) }));

export function foldQuotationGst(q: Quotation & WithGst): { value: Quotation; changed: boolean } {
  const { gstRate = 0, ...rest } = q;
  if (!gstRate) return { value: q, changed: false };
  const k = 1 + gstRate / 100;
  const flat = rest.discountType !== "percent";
  return { value: { ...rest, items: scale(rest.items, k), discountValue: flat && rest.discountValue ? r2(rest.discountValue * k) : rest.discountValue }, changed: true };
}

export function foldInvoiceGst(i: Invoice & WithGst): { value: Invoice; changed: boolean } {
  const { gstRate = 0, ...rest } = i;
  if (!gstRate) return { value: i, changed: false };
  const k = 1 + gstRate / 100;
  return { value: { ...rest, items: scale(rest.items, k), discount: r2(rest.discount * k) }, changed: true };
}
