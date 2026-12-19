import type { LineItem } from "@/types/quotation";
import type { PaymentMode } from "@/types/invoice";

export interface InvoiceDraft {
  customer: string;
  address: string;
  phone: string;
  email: string;
  quotationId?: string;
  quotationNumber?: number;
  date: string;
  dueDate: string;
  items: LineItem[];
  discount: number;
  advance: number;
  advanceMode: PaymentMode;
  paymentDetails: string;
  notes: string;
  /** One term per line. */
  terms: string;
}
