"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Ban, CheckCircle2, FileText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/Field";
import { formatAmount, formatCurrency, formatDate, formatShort } from "@/lib/format";
import { amountPaid, balanceDue, invoiceTotal, todayIso } from "@/lib/invoice-calc";
import type { Invoice, Payment, PaymentMode } from "@/types/invoice";
import { MODES, modeLabel } from "../utils";
import { ChoiceGroup } from "./ChoiceGroup";
import styles from "./PaymentPanel.module.css";

interface Props {
  invoice: Invoice;
  autoFocus?: boolean;
  onAdd: (payment: Omit<Payment, "id">) => Promise<void>;
  onRemove: (payment: Payment) => Promise<void>;
}

export function PaymentPanel({ invoice, autoFocus, onAdd, onRemove }: Props) {
  const total = invoiceTotal(invoice);
  const paid = amountPaid(invoice);
  const balance = balanceDue(invoice);
  const cancelled = !!invoice.cancelledAt;
  const settled = balance <= 0 && !cancelled;
  // Newest first. Older bills have no log yet, so their creation is shown from the invoice date.
  const history = [...(invoice.activity?.some((a) => a.text.startsWith("Bill created")) ? [] : [{ at: invoice.date, text: "Bill created" }]), ...(invoice.activity ?? [])].reverse();
  const payments = [...invoice.payments].sort((a, b) => a.date.localeCompare(b.date));

  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(todayIso);
  const [mode, setMode] = useState<PaymentMode>(payments.at(-1)?.mode ?? "upi");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoFocus) formRef.current?.querySelector<HTMLInputElement>("input")?.focus();
  }, [autoFocus]);

  const value = Number(amount);
  const tooMuch = value > balance;
  const issue = !amount ? "Enter the amount received" : value <= 0 ? "Amount must be more than zero" : tooMuch ? `More than the ${formatCurrency(balance)} still due` : "";
  const half = Math.min(balance, Math.round(total * 0.5));

  const submit = async () => {
    if (issue) return;
    setBusy(true);
    try {
      await onAdd({ amount: value, date, mode, note: note.trim() || undefined });
      setAmount("");
      setNote("");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (p: Payment) => {
    setBusy(true);
    try {
      await onRemove(p);
    } finally {
      setBusy(false);
      setConfirming(null);
    }
  };

  return (
    <aside className={styles.panel} id="pay">
      <div className={styles.head}>
        <p className={styles.label}>{settled || cancelled ? "Status" : "Balance due"}</p>
        {cancelled
          ? <p className={styles.void}><Ban size={22} strokeWidth={2.2} /> Cancelled</p>
          : settled
          ? <p className={styles.settled}><CheckCircle2 size={22} strokeWidth={2.2} /> Paid in full</p>
          : <p className={styles.balance}>₹{formatAmount(balance)}</p>}
        <div className={styles.meter} role="img" aria-label={`${formatCurrency(paid)} of ${formatCurrency(total)} received`}>
          <span style={{ width: `${total ? Math.min(100, (paid / total) * 100) : 0}%` }} />
        </div>
        <p className={styles.sub}>{formatCurrency(paid)} received of {formatCurrency(total)}</p>
      </div>

      <section className={styles.block}>
        <h2 className={styles.heading}>Payment history</h2>
        {payments.length === 0 ? (
          <p className={styles.none}>Nothing recorded yet. Add each payment here when the money reaches you.</p>
        ) : (
          <ul className={styles.ledger}>
            {payments.map((p) => (
              <li key={p.id}>
                <div className={styles.what}>
                  <strong>₹{formatAmount(p.amount)}</strong>
                  <span>{formatShort(p.date)}, {modeLabel(p.mode)}{p.note ? `, ${p.note}` : ""}</span>
                  {p.receiptNo && <Link href={`/billing/${invoice.id}/receipt/${p.id}`} className={styles.receipt}><FileText size={12} /> Receipt REC-{p.receiptNo}</Link>}
                </div>
                {cancelled ? null : confirming === p.id ? (
                  <div className={styles.confirm}>
                    <button type="button" className={styles.sure} disabled={busy} onClick={() => remove(p)}>Remove</button>
                    <button type="button" className={styles.keep} onClick={() => setConfirming(null)}>Keep</button>
                  </div>
                ) : (
                  <button type="button" className={styles.trash} aria-label={`Remove payment of ${formatCurrency(p.amount)}`} onClick={() => setConfirming(p.id)}><Trash2 size={15} /></button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {!settled && !cancelled && (
        <section className={styles.block}>
          <h2 className={styles.heading}>Record a payment</h2>
          <div className={styles.form} ref={formRef}>
            <TextField label="Amount received (₹)" type="number" min={0} value={amount} placeholder="0" onChange={(e) => setAmount(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submit()} hint={amount && tooMuch ? issue : undefined} />
            <div className={styles.quick}>
              {payments.length === 0 && half > 0 && half < balance && <button type="button" onClick={() => setAmount(String(half))}>50% advance, ₹{formatAmount(half)}</button>}
              <button type="button" onClick={() => setAmount(String(balance))}>Full balance, ₹{formatAmount(balance)}</button>
            </div>
            <TextField label="Date received" type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} hint={formatDate(date)} />
            <div className={styles.mode}>
              <span className={styles.modeLabel}>Paid by</span>
              <ChoiceGroup label="Paid by" value={mode} onChange={setMode} options={MODES} />
            </div>
            <TextField label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Cheque number, UPI reference, “on delivery”" />
            <Button onClick={submit} disabled={!!issue || busy} className={styles.submit}>{busy ? "Saving…" : "Record payment"}</Button>
          </div>
        </section>
      )}

      <section className={styles.block}>
        <h2 className={styles.heading}>Activity</h2>
        <ol className={styles.history}>
          {history.map((a, n) => (
            <li key={`${a.at}-${n}`}>
              <span>{a.text}</span>
              <time dateTime={a.at}>{a.at.length === 10 ? formatShort(a.at) : new Date(a.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</time>
            </li>
          ))}
        </ol>
      </section>
    </aside>
  );
}
