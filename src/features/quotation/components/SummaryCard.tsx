import { Eye } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { discountAmount, grandTotal } from "@/lib/calc";
import { formatAmount } from "@/lib/format";
import type { Quotation } from "@/types/quotation";
import { PrivateProfit } from "./PrivateProfit";
import styles from "./SummaryCard.module.css";

export function SummaryCard({ quotation: q, onPreview }: { quotation: Quotation; onPreview?: () => void }) {
  const named = q.items.filter((i) => i.name.trim());
  const discount = discountAmount(q);
  return (
    <aside className={styles.card}>
      <p className={styles.label}>Quotation total</p>
      <p className={styles.total}>₹{formatAmount(grandTotal(q))}</p>
      <p className={styles.note}>{q.items.length} {q.items.length === 1 ? "item" : "items"}</p>
      {named.length > 0 && (
        <dl className={styles.rows}>
          {named.map((i) => (
            <div key={i.id}><dt>{i.qty} × {i.name}</dt><dd>₹{formatAmount(i.unitPrice * i.qty)}</dd></div>
          ))}
          {discount > 0 && <div><dt>Discount{q.discountType === "percent" ? ` (${q.discountValue}%)` : ""}</dt><dd>− ₹{formatAmount(discount)}</dd></div>}
        </dl>
      )}
      <PrivateProfit quotation={q} />
      {onPreview && <Button variant="ghost" className={styles.preview} onClick={onPreview}><Eye size={16} /> Preview quotation</Button>}
    </aside>
  );
}
