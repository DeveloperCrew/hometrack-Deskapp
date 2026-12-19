"use client";

import { useSettings } from "@/hooks/useSettings";
import { amountInWords, formatAmount, formatDate } from "@/lib/format";
import { amountPaid, invoiceTotal } from "@/lib/invoice-calc";
import { BRAND_FILES } from "@/services/settings.service";
import type { Invoice, Payment } from "@/types/invoice";
import { pdfStyle } from "@/lib/document-options";
import { modeLabel } from "../utils";
import { DocFooter, DocHead } from "./InvoiceDocument";
import styles from "./InvoiceDocument.module.css";

/** Where the bill stood right after this payment: what had been received up to and including it. */
function standingAfter(invoice: Invoice, payment: Payment) {
  const order = [...invoice.payments].sort((a, b) => a.date.localeCompare(b.date) || (a.receiptNo ?? 0) - (b.receiptNo ?? 0));
  const upTo = order.slice(0, order.findIndex((p) => p.id === payment.id) + 1);
  const received = amountPaid({ payments: upTo });
  return { received, balance: Math.max(0, Math.round((invoiceTotal(invoice) - received) * 100) / 100) };
}

export function ReceiptDocument({ invoice: i, payment: p }: { invoice: Invoice; payment: Payment }) {
  const { business: COMPANY, firstPage, pdf } = useSettings();
  const o = pdf.billing;
  const { received, balance } = standingAfter(i, p);

  return (
    <div className={styles.doc} style={pdfStyle(o)}>
      <article className={styles.sheet}>
        <DocHead title="PAYMENT RECEIPT" rows={[["Receipt No:", `REC-${p.receiptNo ?? ""}`], ["Date:", formatDate(p.date)], ["Invoice:", `INV-${i.number}`]]} />
        <div className={styles.content}>
          <section className={styles.parties}>
            <div className={styles.to}>
              <h2 className={styles.label}>RECEIVED FROM:</h2>
              <p className={styles.name}>{i.customer}</p>
              <dl>
                {i.phone && <div><dt>Phone:</dt><dd>{i.phone}</dd></div>}
                {i.address && <div><dt>Address:</dt><dd>{i.address}</dd></div>}
              </dl>
            </div>
            <div className={`${styles.due} ${styles.dueDone}`}>
              <span>Amount received</span>
              <strong>₹{formatAmount(p.amount)}</strong>
              <small>by {modeLabel(p.mode)}</small>
            </div>
          </section>

          <p className={styles.words}>{amountInWords(p.amount)}</p>

          <section className={styles.block}>
            <h2 className={styles.label}>PAYMENT DETAILS:</h2>
            <table className={styles.receiptRows}>
              <tbody>
                <tr><td>Paid on</td><td>{formatDate(p.date)}</td></tr>
                <tr><td>Payment mode</td><td>{modeLabel(p.mode)}</td></tr>
                {p.note && <tr><td>Reference</td><td>{p.note}</td></tr>}
                <tr><td>Against invoice</td><td>INV-{i.number}, dated {formatDate(i.date)}</td></tr>
                <tr><td>Invoice total</td><td>₹{formatAmount(invoiceTotal(i))}</td></tr>
                <tr><td>Received so far</td><td>₹{formatAmount(received)}</td></tr>
                <tr><td>{balance > 0 ? "Balance still due" : "Balance"}</td><td>{balance > 0 ? `₹${formatAmount(balance)}` : "Nil, paid in full"}</td></tr>
              </tbody>
            </table>
          </section>

          <div className={styles.close}>
            <p className={styles.thanks}>THANK YOU FOR YOUR PAYMENT.</p>
            <div className={styles.sign}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {o.showSignature && <img src={firstPage.signature || BRAND_FILES.signature} alt="" />}
              <span className={styles.signName}>{COMPANY.signatory}</span>
              <span>Authorized Signatory</span>
            </div>
          </div>
        </div>
        <DocFooter />
      </article>
    </div>
  );
}
