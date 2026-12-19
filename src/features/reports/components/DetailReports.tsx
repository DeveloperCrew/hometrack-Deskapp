"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ChoiceGroup } from "@/features/billing/components/ChoiceGroup";
import { INVOICE_STATUS_LABEL } from "@/features/billing/components/InvoiceStatusBadge";
import { MODES } from "@/features/billing/utils";
import { STATUS_OPTIONS } from "@/components/ui/StatusMenu";
import type { Invoice, InvoiceStatus, PaymentMode } from "@/types/invoice";
import type { Quotation, QuotationStatus } from "@/types/quotation";
import { AGEING, type AgeingId } from "../compute";
import type { DateRange } from "../range";
import { billingReport, collectionReport, outstandingReport, quotationReport, type DetailReport, type DetailTab } from "../tables";
import styles from "./ReportsView.module.css";

const ALL = { id: "all" as const, label: "All" };
const BILL_STATUSES = (["unpaid", "partial", "paid", "overdue", "cancelled"] as InvoiceStatus[]).map((id) => ({ id, label: INVOICE_STATUS_LABEL[id] }));

/**
 * Quotation, billing, collection and outstanding reports.
 * Returns the report plus the one extra filter (status / paid by / ageing) for the shared filter bar.
 */
export function useDetailReport(tab: DetailTab, invoices: Invoice[] | undefined, quotes: Quotation[] | undefined, range: DateRange, today: string): { report: DetailReport | null; filter: ReactNode } {
  const [quoteStatus, setQuoteStatus] = useState<QuotationStatus | "all">("all");
  const [billStatus, setBillStatus] = useState<InvoiceStatus | "all">("all");
  const [mode, setMode] = useState<PaymentMode | "all">("all");
  const [bucket, setBucket] = useState<AgeingId | "all">("all");

  const report = useMemo(() => {
    if (!invoices || !quotes) return null;
    if (tab === "quotation") return quotationReport(quotes, invoices, range, quoteStatus);
    if (tab === "billing") return billingReport(invoices, range, billStatus, today);
    if (tab === "collection") return collectionReport(invoices, range, mode);
    return outstandingReport(invoices, range.to, bucket);
  }, [tab, quotes, invoices, range, today, quoteStatus, billStatus, mode, bucket]);

  const filter = (
    <div className={styles.extra}>
      {tab === "quotation" && (<><span className={styles.filterLabel}>Status</span><ChoiceGroup<QuotationStatus | "all"> label="Quotation status" value={quoteStatus} onChange={setQuoteStatus} options={[ALL, ...STATUS_OPTIONS.map(({ id, label }) => ({ id, label }))]} /></>)}
      {tab === "billing" && (<><span className={styles.filterLabel}>Status</span><ChoiceGroup<InvoiceStatus | "all"> label="Bill status" value={billStatus} onChange={setBillStatus} options={[ALL, ...BILL_STATUSES]} /></>)}
      {tab === "collection" && (<><span className={styles.filterLabel}>Paid by</span><ChoiceGroup<PaymentMode | "all"> label="Payment mode" value={mode} onChange={setMode} options={[ALL, ...MODES.map(({ id, full }) => ({ id, label: full }))]} /></>)}
      {tab === "outstanding" && (<><span className={styles.filterLabel}>Ageing</span><ChoiceGroup<AgeingId | "all"> label="Ageing" value={bucket} onChange={setBucket} options={[ALL, ...AGEING.map(({ id, label }) => ({ id, label }))]} /></>)}
    </div>
  );

  return { report, filter };
}
