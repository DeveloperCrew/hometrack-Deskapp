import type { DiscountType, LineItem } from "@/types/quotation";

export interface QuotationDraft {
  customer: string;
  address: string;
  phone: string;
  email: string;
  subject: string;
  date: string;
  validDays: number;
  items: LineItem[];
  discountType: DiscountType;
  discountValue: number;
  terms: string;
}

export interface StepProps {
  draft: QuotationDraft;
  onChange: (patch: Partial<QuotationDraft>) => void;
  /** Leave out the wizard heading and intro line (the host already titles the section). */
  bare?: boolean;
}
