import type { CSSProperties } from "react";
import type { BankDetails, PdfOptions } from "@/types/settings";

/** Bank details as the lines printed under "How to pay". Blank fields are skipped. */
export function formatBank(b: BankDetails): string {
  const row = (label: string, v: string) => (v.trim() ? `${label}: ${v.trim()}` : "");
  return [
    row("Account name", b.accountName), row("Bank", b.bankName), row("A/C no", b.accountNumber),
    row("IFSC", b.ifsc), row("Branch", b.branch), row("UPI", b.upiId), b.other.trim(),
  ].filter(Boolean).join("\n");
}

export const splitLines = (t: string) => t.split("\n").map((l) => l.trim()).filter(Boolean);

/** Sets the accent colour used by a document. Each document reads it as --orange. */
export const pdfStyle = (p: PdfOptions): CSSProperties => ({ ["--orange" as string]: p.accent });
