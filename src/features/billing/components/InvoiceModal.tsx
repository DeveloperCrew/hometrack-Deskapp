"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IndianRupee, Pencil, Printer, X } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { formatCurrency } from "@/lib/format";
import { balanceDue, invoiceStatus } from "@/lib/invoice-calc";
import { invoiceService } from "@/services/invoice.service";
import type { Invoice, Payment } from "@/types/invoice";
import { CancelBill } from "./CancelBill";
import { FitSheet } from "./FitSheet";
import { InvoiceDocument } from "./InvoiceDocument";
import { InvoiceStatusBadge } from "./InvoiceStatusBadge";
import { PaymentPanel } from "./PaymentPanel";
import styles from "./InvoiceModal.module.css";

interface Props {
  invoice: Invoice;
  onClose: () => void;
  /** Called with the bill after a payment or cancellation, so the list behind the popup follows. */
  onChange: (next: Invoice) => void;
  /** Open with the payment panel showing (the list's "Record payment" button). */
  withPayments?: boolean;
}

/** An invoice in a popup: read it, record payments, edit it or print it without leaving the list. */
export function InvoiceModal({ invoice, onClose, onChange, withPayments }: Props) {
  const toast = useToast();
  const [payOpen, setPayOpen] = useState(!!withPayments);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closeFn = useRef(onClose);
  closeFn.current = onClose;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeFn.current();
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const cancelled = !!invoice.cancelledAt;
  const owing = balanceDue(invoice) > 0;

  const add = async (payment: Omit<Payment, "id">) => {
    try {
      const next = await invoiceService.addPayment(invoice.id, payment);
      onChange(next);
      const left = balanceDue(next);
      toast(left > 0 ? `${formatCurrency(payment.amount)} recorded. ${formatCurrency(left)} still due.` : `${formatCurrency(payment.amount)} recorded. INV-${next.number} is paid in full.`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not record the payment. Please try again.", "error");
    }
  };

  const remove = async (payment: Payment) => {
    try {
      onChange(await invoiceService.removePayment(invoice.id, payment.id));
      toast(`Payment of ${formatCurrency(payment.amount)} removed`);
    } catch {
      toast("Could not remove the payment. Please try again.", "error");
    }
  };

  const cancel = async (reason: string) => {
    try {
      onChange(await invoiceService.cancel(invoice.id, reason));
      toast(`INV-${invoice.number} cancelled. It stays on record.`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not cancel the bill. Please try again.", "error");
    }
  };

  return createPortal(
    <div className={styles.root} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`${styles.panel} ${payOpen ? styles.wide : ""}`} role="dialog" aria-modal="true" aria-label={`Invoice INV-${invoice.number}`}>
        <header className={styles.bar} data-print-hide>
          <h2 className={styles.title}>INV-{invoice.number}<span>{invoice.customer}</span></h2>
          <InvoiceStatusBadge status={invoiceStatus(invoice)} />
          <div className={styles.actions}>
            {!cancelled && (
              <Button variant={owing ? "primary" : "ghost"} aria-pressed={payOpen} onClick={() => setPayOpen((o) => !o)}>
                <IndianRupee size={16} /> {owing ? "Record payment" : "Payments"}
              </Button>
            )}
            {!cancelled && <ButtonLink href={`/billing/${invoice.id}/edit`} variant="ghost"><Pencil size={16} /> Edit</ButtonLink>}
            <Button variant={owing && !cancelled ? "ghost" : "primary"} onClick={() => window.print()}><Printer size={16} /> Print / Save as PDF</Button>
            <button ref={closeRef} type="button" className={styles.close} aria-label="Close" onClick={onClose}><X size={18} /></button>
          </div>
        </header>
        <div className={styles.scroll}>
          <div className={`${styles.body} ${payOpen ? styles.withDrawer : ""}`}>
            <FitSheet><InvoiceDocument invoice={invoice} /></FitSheet>
            {payOpen && (
              <div className={styles.drawer} data-print-hide>
                <PaymentPanel key={invoice.id} invoice={invoice} autoFocus onAdd={add} onRemove={remove} />
                <CancelBill key={`cancel-${invoice.id}`} invoice={invoice} onCancel={cancel} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
