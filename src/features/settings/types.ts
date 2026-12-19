import type { AppSettings, BankDetails, PdfOptions, TermsTemplate } from "@/types/settings";

export type TabId = "admin" | "business" | "brand" | "quotation" | "first-page" | "billing" | "data";

export interface SectionProps {
  draft: AppSettings;
  setAdmin: (patch: Partial<AppSettings["admin"]>) => void;
  setBusiness: (patch: Partial<AppSettings["business"]>) => void;
  setFirstPage: (patch: Partial<AppSettings["firstPage"]>) => void;
  setDefaults: (patch: Partial<AppSettings["defaults"]>) => void;
  setBank: (patch: Partial<BankDetails>) => void;
  setPdf: (doc: "quotation" | "billing", patch: Partial<PdfOptions>) => void;
  setTemplates: (next: TermsTemplate[]) => void;
}
