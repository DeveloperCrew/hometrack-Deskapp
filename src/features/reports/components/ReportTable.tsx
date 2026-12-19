"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Download } from "lucide-react";
import { BulkBar, BulkButton } from "@/components/ui/BulkBar";
import { Checkbox } from "@/components/ui/Checkbox";
import { useToast } from "@/components/ui/Toast";
import { useSelection } from "@/hooks/useSelection";
import { downloadCsv } from "@/lib/csv";
import { formatCurrency, formatDate } from "@/lib/format";
import { rangeLabel, type DateRange } from "../range";
import { reportToCsv, selectionReport, type Cell, type DetailReport, type Kind } from "../tables";
import styles from "./ReportTable.module.css";

const show = (kind: Kind, v: Cell) => (kind === "money" ? formatCurrency(Number(v)) : kind === "date" ? (v ? formatDate(String(v)) : "") : String(v));
const numeric = (k: Kind) => k === "money" || k === "int";

export { downloadCsv };

export function ReportTable({ report: r, range }: { report: DetailReport; range: DateRange }) {
  const toast = useToast();
  const ids = useMemo(() => r.rows.map((x) => x.id), [r.rows]);
  const pick = useSelection(ids);
  const exportSelected = () => {
    const part = selectionReport(r, pick.selected);
    downloadCsv(`hometrack-${r.id}-selected.csv`, reportToCsv(part));
    toast(`${part.rows.length} ${part.rows.length === 1 ? "row" : "rows"} exported`);
  };

  return (
    <section className={styles.panel}>
      <header className={styles.head}>
        <h2 className={styles.title}>{r.title}</h2>
        <p className={styles.period}>{r.id === "outstanding" ? `As on ${formatDate(range.to)}` : rangeLabel(range)}</p>
      </header>

      {pick.selected.length > 0 && (
        <BulkBar count={pick.selected.length} noun="row" onClear={pick.clear}>
          <BulkButton onClick={exportSelected}><Download size={14} /> Export selected</BulkButton>
        </BulkBar>
      )}

      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead>
            <tr><th className={styles.check}><Checkbox label="Select all rows" checked={pick.allOn} indeterminate={pick.someOn} onChange={pick.toggleAll} /></th>{r.columns.map((c) => <th key={c.label} className={numeric(c.kind) ? styles.num : ""}>{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {r.rows.length === 0 ? (
              <tr><td colSpan={r.columns.length + 1} className={styles.empty}>{r.empty}</td></tr>
            ) : r.rows.map((row) => (
              <tr key={row.id} className={row.tone ? styles[row.tone] : ""} data-selected={pick.has(row.id) ? "true" : undefined}>
                <td className={styles.check}><Checkbox label={`Select ${String(row.cells[0])}`} checked={pick.has(row.id)} onChange={() => pick.toggle(row.id)} /></td>
                {row.cells.map((v, n) => {
                  const c = r.columns[n];
                  const text = show(c.kind, v);
                  return (
                    <td key={c.label} className={numeric(c.kind) ? styles.num : ""}>
                      {n === 0 && row.href ? <Link href={row.href} className={styles.link}>{text}</Link> : text || <span className={styles.dash}>–</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          {r.rows.length > 0 && (
            <tfoot>
              <tr><td className={styles.check} />{r.totals.map((v, n) => <td key={r.columns[n].label} className={numeric(r.columns[n].kind) ? styles.num : ""}>{v === "" ? "" : show(r.columns[n].kind === "money" ? "money" : "text", v)}</td>)}</tr>
            </tfoot>
          )}
        </table>
      </div>
      {r.note && <p className={styles.note}>{r.note}</p>}
    </section>
  );
}
