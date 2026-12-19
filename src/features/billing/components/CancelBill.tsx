"use client";

import { useState } from "react";
import { Ban } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { formatCurrency } from "@/lib/format";
import { amountPaid } from "@/lib/invoice-calc";
import type { Invoice } from "@/types/invoice";
import styles from "./CancelBill.module.css";

/** Two-step cancellation: a quiet link, then a plain explanation of what changes. */
export function CancelBill({ invoice, onCancel }: { invoice: Invoice; onCancel: (reason: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const paid = amountPaid(invoice);

  if (invoice.cancelledAt) return null;
  if (!open) return <button type="button" className={styles.open} onClick={() => setOpen(true)}>Cancel this bill…</button>;

  const confirm = async () => {
    setBusy(true);
    try {
      await onCancel(reason);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={styles.box} aria-label="Cancel bill" data-print-hide>
      <h2 className={styles.title}>Cancel INV-{invoice.number}?</h2>
      <p className={styles.text}>The bill stays on record, marked Cancelled, but leaves your totals and reports. No more payments can be added. If it came from a quotation, that quotation can be billed again.</p>
      {paid > 0 && <p className={styles.warn}>{formatCurrency(paid)} was already received. Refund it to the customer yourself. It stays listed here as a record.</p>}
      <TextField label="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Wrong customer, order cancelled" />
      <div className={styles.row}>
        <Button variant="ghost" onClick={() => setOpen(false)}>Keep bill</Button>
        <button type="button" className={styles.confirm} disabled={busy} onClick={confirm}><Ban size={15} /> {busy ? "Cancelling…" : "Cancel bill"}</button>
      </div>
    </section>
  );
}
