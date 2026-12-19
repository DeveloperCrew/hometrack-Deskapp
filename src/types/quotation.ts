export type QuotationStatus = "draft" | "sent" | "accepted" | "rejected" | "expired";

export interface LineItem {
  id: string;
  name: string;
  unitPrice: number;
  qty: number;
  unit?: string; // e.g. "MTR"; shown next to qty and unit price
  /** What the item costs us. Private: never printed on the customer copy. */
  costPrice?: number;
}

export type DiscountType = "percent" | "fixed";

export interface Quotation {
  id: string;
  number: number;
  customer: string;
  address?: string;
  phone?: string;
  email?: string;
  subject?: string;
  terms?: string[];
  date: string; // ISO yyyy-mm-dd
  validUntil: string;
  status: QuotationStatus;
  items: LineItem[];
  discountType?: DiscountType;
  discountValue?: number; // percent, or flat rupees when discountType is "fixed"
  /** 0 or missing for the original. Revisions keep the number: QT-453, QT-453-R1. */
  revision?: number;
  /** Set on an older version once a newer revision replaces it. */
  supersededBy?: string;
}
