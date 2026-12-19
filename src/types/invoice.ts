import type { LineItem } from "./quotation";

export type PaymentMode = "cash" | "upi" | "bank" | "cheque";

export interface Payment {
  id: string;
  date: string; // ISO yyyy-mm-dd
  amount: number;
  mode: PaymentMode;
  note?: string; // cheque number, UPI reference, "advance"…
  /** Numbered when recorded: REC-1, REC-2… Never reused. */
  receiptNo?: number;
}

/** One line of an invoice's history: created, paid, removed, cancelled. */
export interface ActivityEntry {
  at: string; // ISO timestamp
  text: string;
}

export interface Invoice {
  id: string;
  number: number;
  customer: string;
  address?: string;
  phone?: string;
  email?: string;
  quotationId?: string;
  quotationNumber?: number;
  date: string;
  dueDate: string;
  items: LineItem[]; // typed by hand, no stock list behind it
  discount: number; // flat ₹ off the subtotal. Always the amount, even when it was typed as a percent
  /** Set when the discount was typed as a percent. `discount` holds the ₹ that percent came to. */
  discountPercent?: number;
  payments: Payment[]; // recorded by hand as money arrives
  paymentDetails?: string; // bank / UPI lines printed on the invoice
  notes?: string;
  /** Terms printed on the invoice. Older invoices have none and print none. */
  terms?: string[];
  /** Set when the bill is cancelled. It stays on record but leaves every total. */
  cancelledAt?: string;
  cancelReason?: string;
  activity?: ActivityEntry[];
}

/** Derived from the payments recorded, the due date and cancellation. Never stored. */
export type InvoiceStatus = "unpaid" | "partial" | "paid" | "overdue" | "cancelled";
