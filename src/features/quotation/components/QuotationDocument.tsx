"use client";

import { Mail, MapPin, Phone } from "lucide-react";
import { useSettings } from "@/hooks/useSettings";
import { BRAND_FILES, fillPlaceholders } from "@/services/settings.service";
import { discountAmount, grandTotal, subtotal } from "@/lib/calc";
import { quoteNo } from "@/lib/quotation";
import { formatAmount, formatDate } from "@/lib/format";
import { pdfStyle } from "@/lib/document-options";
import type { Quotation } from "@/types/quotation";
import styles from "./QuotationDocument.module.css";

/** Slanted navy block with a yellow bar, as in the reference layout, in Hometrack colours. */
function Header({ q }: { q: Quotation }) {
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
        <div className={styles.h}>QUOTATION</div>
        <dl>
          <div><dt>Quote No:</dt><dd>{quoteNo(q)}</dd></div>
          <div><dt>Date:</dt><dd>{formatDate(q.date)}</dd></div>
          <div><dt>Valid until:</dt><dd>{formatDate(q.validUntil)}</dd></div>
        </dl>
      </div>
    </header>
  );
}

function Footer() {
  const { business: COMPANY, pdf } = useSettings();
  const o = pdf.quotation;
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

function QuotationTo({ q }: { q: Quotation }) {
  return (
    <section className={styles.to}>
      <h2 className={styles.label}>QUOTATION TO:</h2>
      <p className={styles.name}>{q.customer}</p>
      <dl>
        {q.phone && <div><dt>Phone:</dt><dd>{q.phone}</dd></div>}
        {q.email && <div><dt>Email:</dt><dd>{q.email}</dd></div>}
        {q.address && <div><dt>Address:</dt><dd>{q.address}</dd></div>}
      </dl>
    </section>
  );
}

export function QuotationDocument({ quotation: q }: { quotation: Quotation }) {
  const { business: COMPANY, defaults, firstPage: fp, pdf } = useSettings();
  const o = pdf.quotation;
  const lines = (t: string) => fillPlaceholders(t, COMPANY).split("\n").map((l) => l.trim()).filter(Boolean);
  const terms = q.terms?.length ? q.terms : defaults.terms.split("\n").filter(Boolean);
  return (
    <div className={styles.doc} style={pdfStyle(o)}>
      <article className={styles.sheet}>
        <Header q={q} />
        <div className={styles.content}>
          <QuotationTo q={q} />
          <p className={styles.subject}>Subject: {q.subject || "Quotation"}</p>
          <div className={styles.letter}>
            {fp.salutation.trim() && <p>{fp.salutation}</p>}
            {lines(fp.body).map((l, n) => <p key={n}>{l}</p>)}
            {lines(fp.closing).map((l, n) => <p key={`c${n}`}>{l}</p>)}
            {fp.showSignOff && (
              <>
                <p><strong>For {COMPANY.name}</strong></p>
                <p>Mob: {COMPANY.phone}</p>
              </>
            )}
          </div>
          {fp.showClients && (
            <section className={styles.clientsBox}>
              <h2 className={styles.clientsTitle}>{fp.clientsTitle}</h2>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.clients} src={fp.clientsImage || BRAND_FILES.clientsImage} alt="Some of our clients" />
            </section>
          )}
        </div>
        <Footer />
      </article>

      <article className={styles.sheet}>
        <div className={`${styles.content} ${styles.cont}`}>
          <h2 className={styles.sectionTitle}>MATERIALS</h2>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.no}>NO.</th><th>ITEM DESCRIPTION</th>
                <th className={styles.hot}>PRICE</th><th className={styles.hot}>QTY.</th><th className={styles.hot}>TOTAL</th>
              </tr>
            </thead>
            <tbody>
              {q.items.map((i, idx) => (
                <tr key={i.id}>
                  <td className={styles.no}>{String(idx + 1).padStart(2, "0")}</td>
                  <td>{i.name}</td>
                  <td className={styles.num}>{formatAmount(i.unitPrice)}{i.unit && <small> / {i.unit}</small>}</td>
                  <td className={styles.num}>{i.qty}{i.unit && <small> {i.unit}</small>}</td>
                  <td className={styles.num}>{formatAmount(i.unitPrice * i.qty)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              {discountAmount(q) > 0 && <tr><td colSpan={3} className={styles.gap} /><td className={styles.tl}>Subtotal</td><td className={styles.tv}>{formatAmount(subtotal(q))}</td></tr>}
              {discountAmount(q) > 0 && <tr><td colSpan={3} className={styles.gap} /><td className={styles.tl}>Discount{q.discountType === "percent" ? ` (${q.discountValue}%)` : ""}</td><td className={styles.tv}>− {formatAmount(discountAmount(q))}</td></tr>}
              <tr className={styles.grand}><td colSpan={3} className={styles.gap} /><td className={styles.tl}>Total:</td><td className={styles.tv}>₹{formatAmount(grandTotal(q))}</td></tr>
            </tfoot>
          </table>

          {o.showTerms && (
            <section className={styles.termsBox}>
              <h2 className={styles.label}>TERMS &amp; CONDITIONS:</h2>
              <ul className={styles.terms}>{terms.map((t) => <li key={t}>{t}</li>)}</ul>
            </section>
          )}

          <div className={styles.close}>
            <p className={styles.thanks}>{o.thanksLine}</p>
            <div className={styles.sign}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {o.showSignature && <img src={fp.signature || BRAND_FILES.signature} alt="" />}
              <span className={styles.signName}>{COMPANY.signatory}</span>
              <span>Authorized Signatory</span>
            </div>
          </div>
        </div>
        <Footer />
      </article>
    </div>
  );
}
