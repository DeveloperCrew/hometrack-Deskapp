import { Lock } from "lucide-react";
import { profitOf } from "@/lib/calc";
import { formatAmount } from "@/lib/format";
import type { Quotation } from "@/types/quotation";
import styles from "./PrivateProfit.module.css";

/**
 * Buying cost and profit. Shown only inside the app, never on the customer copy:
 * QuotationDocument does not read costPrice at all.
 */
export function PrivateProfit({ quotation, compact }: { quotation: Quotation; compact?: boolean }) {
  const p = profitOf(quotation);
  if (!p.tracked) return null;
  const complete = p.missing === 0;
  const tone = p.profit < 0 ? styles.bad : styles.good;

  if (compact) {
    return complete ? (
      <span className={styles.pill} title="Private. Not printed on the quotation."><Lock size={12} /> Profit <span className={tone}>₹{formatAmount(p.profit)} ({p.margin}%)</span></span>
    ) : (
      <span className={styles.pill} title="Private. Not printed on the quotation."><Lock size={12} /> {p.missing} {p.missing === 1 ? "item has" : "items have"} no buying price</span>
    );
  }

  return (
    <div className={styles.box}>
      <p className={styles.head}><Lock size={12} /> Private, not printed</p>
      <dl className={styles.rows}>
        <div><dt>Buying cost</dt><dd>₹{formatAmount(p.cost)}</dd></div>
        <div><dt>Profit</dt><dd className={complete ? tone : undefined}>{complete ? `₹${formatAmount(p.profit)} (${p.margin}%)` : "Not final"}</dd></div>
      </dl>
      {!complete && <p className={styles.note}>Add a buying price for {p.missing} more {p.missing === 1 ? "item" : "items"} to see the real profit.</p>}
    </div>
  );
}
