"use client";

import type { ReactNode } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";
import { BRAND_FILES } from "@/services/settings.service";
import { formatAmount, formatDate } from "@/lib/format";
import { amountPaid, balanceDue, invoiceDiscount, invoiceStatus, invoiceSubtotal, invoiceTotal } from "@/lib/invoice-calc";
import type { Invoice } from "@/types/invoice";
import { pdfStyle } from "@/lib/document-options";
import { modeLabel } from "../utils";
import { lineCount, paginateInvoice } from "../paginate";
import styles from "./InvoiceDocument.module.css";

export function DocFooter() {
  const { business: COMPANY, pdf } = useSettings();
  const o = pdf.billing;
  return (
    <footer className={styles.foot}>
      {o.showContact && <div className={styles.contact}>
        <span><Phone size={12} /> {COMPANY.phone}</span>
        <span><Mail size={12} /> {COMPANY.email}</span>
        <span><MapPin size={12} /> {COMPANY.address}</span>
      </div>}
      {o.footerNote && <p className={styles.footNote}>{o.footerNote}</p>}
      <div className={styles.bar} />
    </footer>
  );
}

/** Letterhead shared by invoices and receipts: logo, title and a few reference lines. */
export function DocHead({ title, rows }: { title: string; rows: [string, ReactNode][] }) {
  const { firstPage } = useSettings();
  return (
    <header className={styles.head}>
      <svg className={styles.shape} viewBox="0 0 210 38" aria-hidden>
        <polygon points="65,0 210,0 210,12 77,12" fill="var(--orange)" />
        <polygon points="0,0 65,0 77,12 134,12 122,38 0,38" fill="var(--black)" />
      </svg>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.logo} src={firstPage.logo || BRAND_FILES.logo} alt="Home Track Automation" />
      <div className={styles.title}>
        <div className={styles.h}>{title}</div>
        <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </div>
    </header>
  );
}

export function InvoiceDocument({ invoice: i }: { invoice: Invoice }) {
  const { business: COMPANY, firstPage, pdf } = useSettings();
  const o = pdf.billing;
  const discount = invoiceDiscount(i);
  const paid = amountPaid(i);
  const balance = balanceDue(i);
  const status = invoiceStatus(i);
  const isPaid = status === "paid";
  const cancelled = status === "cancelled";
  const payments = [...i.payments].sort((a, b) => a.date.localeCompare(b.date));

  const showPay = o.showBank && !!i.paymentDetails;
  const showTerms = o.showTerms && !!i.terms?.length;
  const footerPx = 72 + (o.showContact && COMPANY.address.length > 40 ? 20 : 0) + (o.footerNote ? 20 * lineCount(o.footerNote, 110) : 0);
  // One A4 sheet per printed page: a long item list carries on to the next sheet.
  const sheets = paginateInvoice(i, { showPay: showPay || !!i.notes, showTerms, footerPx });

  return (
    <div className={styles.doc} style={pdfStyle(o)}>
      {sheets.map((sheet, n) => (
        <article key={n} className={styles.sheet} aria-label={`Page ${n + 1} of ${sheets.length}`}>
          {cancelled && <div className={styles.stamp} aria-label="Cancelled">CANCELLED</div>}
          {n === 0 && (
            <DocHead title="INVOICE" rows={[
              ["Invoice No:", i.number], ["Date:", formatDate(i.date)], ["Due date:", formatDate(i.dueDate)],
              ...(i.quotationNumber ? [["Quote ref:", `QT-${i.quotationNumber}`] as [string, ReactNode]] : []),
            ]} />
          )}

          <div className={`${styles.content} ${n > 0 ? styles.cont : ""}`}>
            {n === 0 ? (
              <>
                <section className={styles.parties}>
                  <div className={styles.to}>
                    <h2 className={styles.label}>BILL TO:</h2>
                    <p className={styles.name}>{i.customer}</p>
                    <dl>
                      {i.phone && <div><dt>Phone:</dt><dd>{i.phone}</dd></div>}
                      {i.email && <div><dt>Email:</dt><dd>{i.email}</dd></div>}
                      {i.address && <div><dt>Address:</dt><dd>{i.address}</dd></div>}
                    </dl>
                  </div>
                  <div className={`${styles.due} ${isPaid ? styles.dueDone : ""} ${cancelled ? styles.dueVoid : ""}`}>
                    <span>{cancelled ? "Cancelled" : isPaid ? "Paid in full" : "Balance due"}</span>
                    <strong>₹{formatAmount(isPaid || cancelled ? invoiceTotal(i) : balance)}</strong>
                    {cancelled ? <small>on {formatDate(i.cancelledAt as string)}</small> : !isPaid && <small>by {formatDate(i.dueDate)}</small>}
                  </div>
                </section>
                <h2 className={styles.sectionTitle}>ITEMS</h2>
              </>
            ) : (
              <p className={styles.contLabel}>INV-{i.number} <span>Page {n + 1} of {sheets.length}</span></p>
            )}

            {sheet.rows.length > 0 && (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={styles.no}>NO.</th><th>ITEM DESCRIPTION</th>
                    <th className={styles.hot}>PRICE</th><th className={styles.hot}>QTY.</th><th className={styles.hot}>TOTAL</th>
                  </tr>
                </thead>
                <tbody>
                  {sheet.rows.map((idx) => {
                    const x = i.items[idx];
                    return (
                      <tr key={x.id}>
                        <td className={styles.no}>{String(idx + 1).padStart(2, "0")}</td>
                        <td>{x.name}</td>
                        <td className={styles.num}>{formatAmount(x.unitPrice)}{x.unit && <small> / {x.unit}</small>}</td>
                        <td className={styles.num}>{x.qty}{x.unit && <small> {x.unit}</small>}</td>
                        <td className={styles.num}>{formatAmount(x.unitPrice * x.qty)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}

            {/* Printed once, under the last item. Not a table footer, which would repeat on every page. */}
            {sheet.totals && (
              <table className={styles.totals}>
                <tbody>
                  {discount > 0 && <tr><td className={styles.tl}>Subtotal</td><td className={styles.tv}>{formatAmount(invoiceSubtotal(i))}</td></tr>}
                  {discount > 0 && <tr><td className={styles.tl}>Discount{i.discountPercent ? ` (${i.discountPercent}%)` : ""}</td><td className={styles.tv}>− {formatAmount(discount)}</td></tr>}
                  <tr><td className={`${styles.tl} ${styles.bold}`}>Total</td><td className={styles.tv}>₹{formatAmount(invoiceTotal(i))}</td></tr>
                  {paid > 0 && <tr><td className={styles.tl}>Received</td><td className={styles.tv}>− {formatAmount(paid)}</td></tr>}
                  <tr className={styles.grand}><td className={styles.tl}>Balance due</td><td className={styles.tv}>₹{formatAmount(balance)}</td></tr>
                </tbody>
              </table>
            )}

            {sheet.blocks.includes("payments") && (
              <section className={styles.block}>
                <h2 className={styles.label}>PAYMENTS RECEIVED:</h2>
                <table className={styles.ledger}>
                  <tbody>
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td>{formatDate(p.date)}</td>
                        <td>{modeLabel(p.mode)}{p.note ? `, ${p.note}` : ""}</td>
                        <td className={styles.right}>₹{formatAmount(p.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}

            {sheet.blocks.includes("pay") && (
              <section className={`${styles.block} ${styles.cols}`}>
                {showPay && <div><h2 className={styles.label}>HOW TO PAY:</h2><p className={styles.text}>{i.paymentDetails}</p></div>}
                {i.notes && <div><h2 className={styles.label}>NOTES:</h2><p className={styles.text}>{i.notes}</p></div>}
              </section>
            )}

            {sheet.blocks.includes("terms") && (
              <section className={styles.block}>
                <h2 className={styles.label}>TERMS &amp; CONDITIONS:</h2>
                <ul className={styles.termList}>{i.terms?.map((t) => <li key={t}>{t}</li>)}</ul>
              </section>
            )}

            {sheet.blocks.includes("close") && (
              <div className={styles.close}>
                <p className={styles.thanks}>{o.thanksLine}</p>
                <div className={styles.sign}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {o.showSignature && <img src={firstPage.signature || BRAND_FILES.signature} alt="" />}
                  <span className={styles.signName}>{COMPANY.signatory}</span>
                  <span>Authorized Signatory</span>
                </div>
              </div>
            )}
          </div>
          <DocFooter />
        </article>
      ))}
    </div>
  );
}
