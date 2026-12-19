import { Pencil } from "lucide-react";
import { discountAmount, grandTotal } from "@/lib/calc";
import { formatAmount, formatDate } from "@/lib/format";
import type { QuotationDraft } from "../types";
import { draftToQuotation } from "../utils";
import { PrivateProfit } from "./PrivateProfit";
import styles from "./StepForm.module.css";

export function StepReview({ draft, onEdit }: { draft: QuotationDraft; onEdit: (step: number) => void }) {
  const q = draftToQuotation(draft);
  const discount = discountAmount(q);
  const edit = (step: number) => (
    <button type="button" className={styles.edit} onClick={() => onEdit(step)}><Pencil size={12} /> Edit</button>
  );
  return (
    <div className={styles.review}>
      <div>
        <h2 className={styles.heading}>Review and save</h2>
        <p className={styles.lead}>Check everything below, or use Preview to see the printed quotation. You can print or save it as a PDF after saving.</p>
      </div>
      <div className={styles.block}>
        <p className={styles.blockTitle}>Customer {edit(0)}</p>
        <p className={styles.strong}>{q.customer}</p>
        <p className={styles.muted}>{[q.address, q.phone, q.email].filter(Boolean).join(", ") || "No contact details added"}</p>
        <p className={styles.muted}>{q.subject}. Dated {formatDate(q.date)}, valid until {formatDate(q.validUntil)}.</p>
      </div>
      <div className={styles.block}>
        <p className={styles.blockTitle}>{q.items.length} {q.items.length === 1 ? "item" : "items"} {edit(1)}</p>
        {q.items.map((i) => (
          <p key={i.id} className={styles.line}><span>{i.qty}{i.unit ? ` ${i.unit}` : ""} × {i.name}</span><span>₹{formatAmount(i.unitPrice * i.qty)}</span></p>
        ))}
        {discount > 0 && <p className={styles.line}><span>Discount{q.discountType === "percent" ? ` (${q.discountValue}%)` : ""}</span><span>− ₹{formatAmount(discount)}</span></p>}
        <p className={`${styles.line} ${styles.total}`}><span>Total</span><span>₹{formatAmount(grandTotal(q))}</span></p>
        <PrivateProfit quotation={q} />
      </div>
      <div className={styles.block}>
        <p className={styles.blockTitle}>Terms {edit(2)}</p>
        <ul className={styles.terms}>{q.terms?.map((t) => <li key={t}>{t}</li>)}</ul>
      </div>
    </div>
  );
}
