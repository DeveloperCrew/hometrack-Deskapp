import { quotationHref } from "@/lib/links";
import Link from "next/link";
import { FileText } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { grandTotal } from "@/lib/calc";
import { quoteLabel } from "@/lib/quotation";
import { formatCurrency, formatShort } from "@/lib/format";
import type { Quotation } from "@/types/quotation";
import styles from "./NextAction.module.css";

export function NextAction({ quotation: q }: { quotation?: Quotation }) {
  if (!q) return null;
  const verb = q.status === "draft" ? "Send" : "Follow up on";
  return (
    <section className={styles.card}>
      <div className={styles.kicker}><FileText size={15} /> Needs your attention</div>
      <h2 className={styles.title}>{verb} quotation {quoteLabel(q)} for {q.customer}</h2>
      <dl className={styles.facts}>
        <div><dt>Amount</dt><dd>{formatCurrency(grandTotal(q))}</dd></div>
        <div><dt>Valid until</dt><dd>{formatShort(q.validUntil)}</dd></div>
        <div><dt>Status</dt><dd><StatusBadge status={q.status} /></dd></div>
      </dl>
      <div className={styles.actions}>
        <Link href={quotationHref(q.id)} className={styles.link}>Review</Link>
        <Link href={`/quotation/${q.id}/edit`} className={styles.link}>Edit</Link>
        <button type="button" className={styles.primary}>{q.status === "draft" ? "Send quote" : "Mark followed up"}</button>
      </div>
    </section>
  );
}
