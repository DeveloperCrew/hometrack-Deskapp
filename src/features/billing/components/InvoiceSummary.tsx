import type { ReactNode } from "react";
import { formatAmount } from "@/lib/format";
import { amountPaid, balanceDue, invoiceDiscount, invoiceSubtotal, invoiceTotal } from "@/lib/invoice-calc";
import type { Invoice } from "@/types/invoice";
import styles from "./InvoiceSummary.module.css";

interface Props {
  invoice: Invoice;
  hint?: string;
  children?: ReactNode; // the save button
}

export function InvoiceSummary({ invoice: i, hint, children }: Props) {
  const named = i.items.filter((x) => x.name.trim());
  const discount = invoiceDiscount(i);
  const paid = amountPaid(i);
  return (
    <aside className={styles.card}>
      <p className={styles.label}>Balance due</p>
      <p className={styles.total}>₹{formatAmount(balanceDue(i))}</p>
      <p className={styles.note}>{i.items.length} {i.items.length === 1 ? "item" : "items"}</p>

      {named.length > 0 && (
        <dl className={styles.rows}>
          {named.map((x) => (
            <div key={x.id}><dt>{x.qty} × {x.name}</dt><dd>₹{formatAmount(x.unitPrice * x.qty)}</dd></div>
          ))}
        </dl>
      )}

      <dl className={`${styles.rows} ${styles.sums}`}>
        <div><dt>Subtotal</dt><dd>₹{formatAmount(invoiceSubtotal(i))}</dd></div>
        {discount > 0 && <div><dt>Discount{i.discountPercent ? ` (${i.discountPercent}%)` : ""}</dt><dd>− ₹{formatAmount(discount)}</dd></div>}
        <div className={styles.strong}><dt>Invoice total</dt><dd>₹{formatAmount(invoiceTotal(i))}</dd></div>
        {paid > 0 && <div><dt>Advance received</dt><dd>− ₹{formatAmount(paid)}</dd></div>}
      </dl>

      {children}
      {hint && <p className={styles.hint} role="status">{hint}</p>}
    </aside>
  );
}
