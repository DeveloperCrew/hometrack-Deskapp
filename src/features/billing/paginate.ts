import { amountPaid, invoiceDiscount } from "@/lib/invoice-calc";
import type { Invoice } from "@/types/invoice";

/**
 * Splits an invoice into A4 sheets. Each sheet is exactly one printed page, so a long item list
 * carries on to the next sheet instead of being cut off, and the totals, notes, terms and
 * signature always land whole on a page.
 *
 * Heights are estimates in CSS pixels (96 per inch), tuned a little high so that a page is never
 * overfilled. A page with some room to spare is fine. A cut-off signature is not.
 */
export type BlockKind = "payments" | "pay" | "terms" | "close";
export interface Sheet {
  /** Indexes of the items printed on this sheet. */
  rows: number[];
  /** The subtotal, total and balance box. */
  totals: boolean;
  blocks: BlockKind[];
}
export interface PageOptions {
  showPay: boolean;
  showTerms: boolean;
  /** Height of the contact line, note and black bar at the foot of every sheet. */
  footerPx: number;
}

const MM = 3.7795;
const PAGE = 297 * MM;
const LINE = 21.6;
const ROW = 50; // padding, border and one line of text
const THEAD = 44;
const TOTAL_ROW = 44;

const HEAD = 38 * MM; // banner, first page only
const TOP_FIRST = 12 * MM;
const TOP_NEXT = 16 * MM;
const BOTTOM = 8 * MM;
const SECTION_TITLE = 46; // "ITEMS" and its rule
const CONTINUED = 40; // "INV-12, page 2 of 2" line on later pages
const GAP = 9 * MM;

/** How many lines a text takes when about `perLine` characters fit on one. */
export function lineCount(text: string, perLine: number): number {
  return text.split("\n").reduce((total, para) => {
    let count = 1;
    let len = 0;
    for (const word of para.split(/\s+/).filter(Boolean)) {
      if (len && len + 1 + word.length > perLine) { count++; len = word.length; } else { len += (len ? 1 : 0) + word.length; }
      while (len > perLine) { count++; len -= perLine; }
    }
    return total + count;
  }, 0);
}

interface Unit { h: number; row?: number; totals?: boolean; block?: BlockKind }

export function paginateInvoice(i: Invoice, o: PageOptions): Sheet[] {
  const n = i.items.length;
  const hasDiscount = invoiceDiscount(i) > 0;
  const totalsH = ((hasDiscount ? 2 : 0) + 1 + (amountPaid(i) > 0 ? 1 : 0) + 1) * TOTAL_ROW + 2;
  const rowH = (idx: number) => ROW + (lineCount(i.items[idx].name || " ", 30) - 1) * LINE;

  // "Bill to" block: the name, contact lines, and the balance box beside them.
  const partiesH = Math.max(
    100,
    lineCount(i.customer, 30) * 27 + 8 + (i.phone ? 22 : 0) + (i.email ? 22 : 0) + (i.address ? lineCount(i.address, 44) * 20 + 3 : 0),
  ) + GAP;

  const units: Unit[] = [];
  for (let idx = 0; idx < n; idx++) {
    // The last item travels with the totals, so a total never sits alone on a page.
    units.push(idx === n - 1 ? { h: rowH(idx) + totalsH, row: idx, totals: true } : { h: rowH(idx), row: idx });
  }
  if (i.payments.length) units.push({ h: GAP + 32 + 34 * i.payments.length, block: "payments" });
  if (o.showPay && (i.paymentDetails || i.notes)) {
    const l = Math.max(i.paymentDetails ? lineCount(i.paymentDetails, 42) : 0, i.notes ? lineCount(i.notes, 42) : 0);
    units.push({ h: GAP + 32 + l * 21.5, block: "pay" });
  }
  if (o.showTerms && i.terms?.length) units.push({ h: GAP + 32 + i.terms.reduce((s, t) => s + lineCount(t, 80) * 21.5 + 4, 0), block: "terms" });
  units.push({ h: 16 * MM + 90, block: "close" });

  const firstFixed = HEAD + TOP_FIRST + partiesH + SECTION_TITLE + BOTTOM + o.footerPx;
  const nextFixed = TOP_NEXT + CONTINUED + BOTTOM + o.footerPx;

  const sheets: Sheet[] = [];
  let used = 0;
  for (const u of units) {
    let sheet = sheets[sheets.length - 1];
    if (!sheet || used + u.h > PAGE) {
      sheet = { rows: [], totals: false, blocks: [] };
      used = (sheets.length === 0 ? firstFixed : nextFixed) + (u.row !== undefined ? THEAD : 0);
      sheets.push(sheet);
    }
    if (u.row !== undefined) sheet.rows.push(u.row);
    if (u.totals) sheet.totals = true;
    if (u.block) sheet.blocks.push(u.block);
    used += u.h;
  }
  return sheets;
}
