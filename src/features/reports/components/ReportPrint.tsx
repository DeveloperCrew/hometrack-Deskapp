"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useSettings } from "@/hooks/useSettings";
import { BRAND_FILES } from "@/services/settings.service";
import { pdfStyle } from "@/lib/document-options";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Report } from "../compute";
import { rangeLabel, type DateRange } from "../range";
import type { Cell, DetailReport, Kind, Stat } from "../tables";
import { MonthlyChart } from "./MonthlyChart";
import { AgeingCard, CustomersCard, ModesCard, QuotesCard } from "./ReportCards";
import styles from "./ReportPrint.module.css";

const show = (kind: Kind, v: Cell) => (kind === "money" ? formatCurrency(Number(v)) : kind === "date" ? (v ? formatDate(String(v)) : "") : String(v));
const numeric = (k: Kind) => k === "money" || k === "int";

interface Props {
  tab: string;
  stats: Stat[];
  overview: Report | null;
  detail: DetailReport | null;
  range: DateRange;
  today: string;
}

/**
 * The report as a document: letterhead, period, key figures, then the table or charts.
 * Hidden on screen. It is what Print / Save as PDF produces.
 * Every sheet is A4 portrait. Tables with many columns switch to a denser type size.
 */
export function ReportPrint({ tab, stats, overview, detail, range, today }: Props) {
  const { business, firstPage, pdf } = useSettings();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // While printing, tell the stylesheet to hide the whole app (sidebar, top bar, page layout) so the report is
  // the only thing on the paper. Nothing else can add an empty or black sheet. Works for the button and for Ctrl+P.
  useEffect(() => {
    const on = () => { document.body.dataset.printing = "report"; };
    const off = () => { delete document.body.dataset.printing; };
    window.addEventListener("beforeprint", on);
    window.addEventListener("afterprint", off);
    return () => { window.removeEventListener("beforeprint", on); window.removeEventListener("afterprint", off); off(); };
  }, []);

  if (!mounted || (!overview && !detail)) return null;

  const dense = !!detail && detail.columns.length > 9;
  const title = detail ? detail.title : "Business overview";
  const period = detail?.id === "outstanding" ? `As on ${formatDate(range.to)}` : rangeLabel(range);
  const section = detail ? detail.title.replace(/ report$/i, "").toUpperCase() : "CASH FLOW";

  const doc = (
    <div className={styles.doc} data-report-doc style={pdfStyle(pdf.billing)} data-print-page="report" data-tab={tab}>
      <header className={styles.banner}>
        <svg className={styles.shape} viewBox="0 0 186 30" preserveAspectRatio="none" aria-hidden>
          <rect width="186" height="30" fill="var(--black)" />
          <polygon points="112,0 186,0 186,6 117,6" fill="var(--orange)" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.logo} src={firstPage.logo || BRAND_FILES.logo} alt={business.name} />
        <div className={styles.heading}>
          <span className={styles.kicker}>REPORT</span>
          <h1 className={styles.title}>{title}</h1>
        </div>
      </header>

      <dl className={styles.meta}>
        <div><dt>Period</dt><dd>{period}</dd></div>
        <div><dt>Generated on</dt><dd>{formatDate(today)}</dd></div>
        <div><dt>Prepared by</dt><dd>{business.name}<small>{[business.phone, business.email].filter(Boolean).join("  ·  ")}</small></dd></div>
      </dl>

      <section className={styles.stats} style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }} aria-label="Key figures">
        {stats.map((s) => (
          <div key={s.label} className={styles.stat}>
            <p className={styles.statLabel}>{s.label}</p>
            <p className={styles.statValue}>{s.value}</p>
            {s.note && <p className={`${styles.statNote} ${s.late ? styles.late : ""}`}>{s.note}</p>}
          </div>
        ))}
      </section>

      <h2 className={styles.section}>{section}</h2>

      {overview && (
        <>
          <div className={styles.chart}><MonthlyChart months={overview.months} /></div>
          <div className={styles.legend}><i className={styles.inv} />Invoiced<i className={styles.rec} />Received</div>
          <div className={styles.cards}>
            <AgeingCard report={overview} today={today} />
            <CustomersCard report={overview} />
            <QuotesCard report={overview} />
            <ModesCard report={overview} />
          </div>
        </>
      )}

      {detail && (
        <>
          <table className={`${styles.table} ${dense ? styles.dense : ""}`}>
            <thead>
              <tr>{detail.columns.map((c) => <th key={c.label} className={numeric(c.kind) ? styles.num : ""}>{c.label}</th>)}</tr>
            </thead>
            <tbody>
              {detail.rows.map((row) => (
                <tr key={row.id} className={row.tone ? styles[row.tone] : ""}>
                  {row.cells.map((v, n) => {
                    const c = detail.columns[n];
                    return <td key={c.label} className={`${numeric(c.kind) ? styles.num : ""} ${c.kind === "date" ? styles.date : ""} ${n === 0 ? styles.first : ""}`}>{show(c.kind, v) || "–"}</td>;
                  })}
                </tr>
              ))}
              {/* A body row, not a table footer: a footer would repeat on every page. */}
              {detail.rows.length > 0 && (
                <tr className={styles.total}>
                  {detail.totals.map((v, n) => <td key={detail.columns[n].label} className={numeric(detail.columns[n].kind) ? styles.num : ""}>{v === "" ? "" : show(detail.columns[n].kind === "money" ? "money" : "text", v)}</td>)}
                </tr>
              )}
            </tbody>
          </table>
          {detail.rows.length === 0 && <p className={styles.empty}>{detail.empty}</p>}
          {detail.note && <p className={styles.note}>{detail.note}</p>}
        </>
      )}

      <footer className={styles.end}>
        <span>{business.name}{business.address ? `, ${business.address}` : ""}</span>
        <span>Generated {formatDate(today)} from Hometrack Billing</span>
      </footer>
    </div>
  );
  // Rendered straight into <body>, outside the app layout.
  return createPortal(doc, document.body);
}
