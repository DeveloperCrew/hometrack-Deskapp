"use client";

import { quotationHref } from "@/lib/links";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Download, Eye } from "lucide-react";
import { BulkBar, BulkButton, BulkLabel } from "@/components/ui/BulkBar";
import { Checkbox } from "@/components/ui/Checkbox";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { STATUS_OPTIONS, StatusMenu, statusLabel } from "@/components/ui/StatusMenu";
import { useToast } from "@/components/ui/Toast";
import { useSelection } from "@/hooks/useSelection";
import { downloadCsv, toCsv } from "@/lib/csv";
import { grandTotal } from "@/lib/calc";
import { quoteLabel } from "@/lib/quotation";
import { formatCurrency, formatShort } from "@/lib/format";
import type { Quotation, QuotationStatus } from "@/types/quotation";
import styles from "./RecentQuotations.module.css";

export type QuotationTab = "all" | QuotationStatus;
type Tab = QuotationTab;

export const QUOTATION_TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "sent", label: "Sent" },
  { id: "draft", label: "Drafts" },
  { id: "accepted", label: "Accepted" },
  { id: "rejected", label: "Rejected" },
  { id: "expired", label: "Expired" },
];

const NEXT_STEP: Record<QuotationStatus, string> = {
  draft: "Finish and send",
  sent: "Follow up by call",
  accepted: "Create invoice",
  rejected: "Ask for feedback",
  expired: "Renew quotation",
};

const TABS = QUOTATION_TABS;

interface Props {
  items: Quotation[];
  /** Open a quotation in a popup instead of navigating to its page. */
  onView?: (q: Quotation) => void;
  /** Drive the status filter from outside (the Quotation page does); the panel then hides its own tabs. */
  tab?: Tab;
  /** Show only the newest N rows. */
  limit?: number;
  /** Turns on the tick boxes and the "Mark as" bulk action. */
  onBulkStatus?: (ids: string[], status: QuotationStatus) => Promise<void>;
  /** Turns the Status cell into a menu so one quotation can be moved on by hand. */
  onStatusChange?: (q: Quotation, status: QuotationStatus) => void;
}

export function RecentQuotations({ items, onView, tab: controlled, limit, onBulkStatus, onStatusChange }: Props) {
  const toast = useToast();
  const [own, setTab] = useState<Tab>("all");
  const tab = controlled ?? own;

  const countOf = (t: Tab) => (t === "all" ? items.length : items.filter((q) => q.status === t).length);
  const rows = useMemo(() => {
    const list = tab === "all" ? items : items.filter((q) => q.status === tab);
    return limit ? list.slice(0, limit) : list;
  }, [items, tab, limit]);
  const ids = useMemo(() => rows.map((q) => q.id), [rows]);
  const pick = useSelection(ids);
  const selectable = Boolean(onBulkStatus);
  const cols = 6 + (onView ? 1 : 0) + (selectable ? 1 : 0);

  const exportSelected = () => {
    const list = rows.filter((q) => pick.selected.includes(q.id));
    downloadCsv("hometrack-quotations-selected.csv", toCsv([
      ["Quotation", "Date", "Valid until", "Customer", "Items", "Amount", "Status"],
      ...list.map((q) => [quoteLabel(q), q.date, q.validUntil, q.customer, q.items.length, grandTotal(q), statusLabel(q.status)]),
    ]));
    toast(`${list.length} ${list.length === 1 ? "quotation" : "quotations"} exported`);
  };
  const markAs = async (status: QuotationStatus) => {
    if (!onBulkStatus) return;
    const chosen = pick.selected;
    try {
      await onBulkStatus(chosen, status);
      toast(`${chosen.length} ${chosen.length === 1 ? "quotation" : "quotations"} marked as ${statusLabel(status)}`);
      pick.clear();
    } catch {
      toast("Could not update the status. Please try again.", "error");
    }
  };

  return (
    <section className={styles.panel}>
      {controlled === undefined && <div className={styles.toolbar}>
        <div className={styles.tabs} role="tablist">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={`${styles.tab} ${tab === t.id ? styles.tabActive : ""}`} onClick={() => { setTab(t.id); }}>
              {t.label} <span className={styles.count}>{countOf(t.id)}</span>
            </button>
          ))}
        </div>
      </div>}

      {selectable && pick.selected.length > 0 && (
        <BulkBar count={pick.selected.length} noun="quotation" onClear={pick.clear}>
          <BulkButton onClick={exportSelected}><Download size={14} /> Export CSV</BulkButton>
          <BulkLabel>Mark as</BulkLabel>
          {STATUS_OPTIONS.map((o) => <BulkButton key={o.id} onClick={() => markAs(o.id)}>{o.label}</BulkButton>)}
        </BulkBar>
      )}

      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              {selectable && <th className={styles.check}><Checkbox label="Select all quotations" checked={pick.allOn} indeterminate={pick.someOn} onChange={pick.toggleAll} /></th>}
              <th>Quotation</th>
              <th>Customer</th>
              <th className={styles.num}>Amount</th>
              <th>Valid until</th>
              <th>Status</th>
              <th>Next step</th>
              {onView && <th aria-label="Actions" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((q) => (
              <tr key={q.id} data-selected={selectable && pick.has(q.id) ? "true" : undefined}>
                {selectable && <td className={styles.check}><Checkbox label={`Select ${quoteLabel(q)}`} checked={pick.has(q.id)} onChange={() => pick.toggle(q.id)} /></td>}
                <td>{onView ? <button type="button" className={`${styles.primary} ${styles.open}`} onClick={() => onView(q)}>{quoteLabel(q)}</button> : <Link href={quotationHref(q.id)} className={styles.primary}>{quoteLabel(q)}</Link>}<span className={styles.secondary}>Dated {formatShort(q.date)}</span></td>
                <td><span className={styles.primary}>{q.customer}</span><span className={styles.secondary}>{q.items.length} {q.items.length === 1 ? "item" : "items"}</span></td>
                <td className={styles.num}><span className={styles.primary}>{formatCurrency(grandTotal(q))}</span></td>
                <td><span className={styles.primary}>{formatShort(q.validUntil)}</span></td>
                <td>{onStatusChange ? <StatusMenu status={q.status} onChange={(s) => onStatusChange(q, s)} label={`Change status of ${quoteLabel(q)}`} /> : <StatusBadge status={q.status} />}</td>
                <td className={styles.step}>{NEXT_STEP[q.status]}</td>
                {onView && <td className={styles.num}><button type="button" className={styles.view} aria-label={`View ${quoteLabel(q)}`} onClick={() => onView(q)}><Eye size={15} /> View</button></td>}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={cols} className={styles.empty}>No quotations in this view yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

    </section>
  );
}
