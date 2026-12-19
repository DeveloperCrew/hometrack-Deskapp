export interface BusinessProfile {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  signatory: string;
}

/** The person signed in to this admin. Shown in the top bar. Separate from the business details printed on documents. */
export interface AdminProfile {
  name: string;
  /** Job title shown under the name, for example "Owner". */
  role: string;
  email: string;
  phone: string;
  /** Profile photo as a small square data URL. Empty means show initials. */
  photo: string;
}

export interface DocumentDefaults {
  /** Days a quotation stays valid. */
  quoteValidDays: number;
  /** Days after the invoice date that payment is due. */
  invoiceDueDays: number;
  /** One quotation term per line. */
  terms: string;
  /** One invoice term per line. Pre-filled on each new invoice. */
  invoiceTerms: string;
}

/** Printed under "How to pay" on invoices and pre-filled on each new one. */
export interface BankDetails {
  accountName: string;
  bankName: string;
  accountNumber: string;
  ifsc: string;
  branch: string;
  upiId: string;
  /** Anything else, one line each: cheque payee, QR note, and so on. */
  other: string;
}

/** How the printed PDF looks. One set for quotations, one for invoices and receipts. */
export interface PdfOptions {
  /** Header shape, headings and table highlights. #rrggbb. */
  accent: string;
  /** Line printed above the signature, for example "THANK YOU FOR BUSINESS WITH US." */
  thanksLine: string;
  /** Small line under the contact details, for example a jurisdiction note. */
  footerNote: string;
  showSignature: boolean;
  showContact: boolean;
  /** Quotations and invoices: print the terms block. */
  showTerms: boolean;
  /** Invoices and receipts: print the bank / UPI block. */
  showBank: boolean;
}

/** A named set of terms that can be dropped into any quotation or invoice. */
export interface TermsTemplate {
  id: string;
  name: string;
  kind: "quotation" | "invoice";
  /** One term per line. */
  lines: string;
}

/** The cover page of a quotation: letter text, client logos and brand images. */
export interface FirstPage {
  /** Default "Subject:" line for new quotations. */
  subject: string;
  salutation: string;
  /** Letter paragraphs, one per line. {company}, {phone} and {email} are filled in when printed. */
  body: string;
  /** Closing lines, one per line. */
  closing: string;
  /** Print "For <company>" and "Mob: <phone>" under the closing. */
  showSignOff: boolean;
  showClients: boolean;
  clientsTitle: string;
  /** Replacement images as data URLs. Empty means use the file in public/brand. */
  logo: string;
  clientsImage: string;
  signature: string;
}

export interface AppSettings {
  admin: AdminProfile;
  business: BusinessProfile;
  defaults: DocumentDefaults;
  firstPage: FirstPage;
  bank: BankDetails;
  pdf: { quotation: PdfOptions; billing: PdfOptions };
  termTemplates: TermsTemplate[];
}
