import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { formatCurrency, formatShort } from "@/lib/format";
import { daysBetween } from "@/lib/invoice-calc";
import { invoiceHref } from "@/lib/links";
import { modeLabel } from "@/features/billing/utils";
import { STATUS_OPTIONS } from "@/components/ui/StatusMenu";
import type { Report } from "../compute";
import styles from "./ReportCards.module.css";

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

export function AgeingCard({ report: r, today }: { report: Report; today: string }) {
  const peak = Math.max(...r.ageing.map((b) => b.amount), 1);
  return (
    <Card title="Who still owes you" className={styles.stretch}>
      {r.openCount === 0 ? (
        <p className={styles.empty}>Every invoice is settled.</p>
      ) : (
        <>
          <ul className={styles.rows}>
            {r.ageing.map((b) => (
              <li key={b.id} className={b.count === 0 ? styles.idle : undefined}>
                <div className={styles.head}>
                  <span className={styles.name}>{b.label}<small>{b.count} {b.count === 1 ? "invoice" : "invoices"}</small></span>
                  <span className={styles.value}>{formatCurrency(b.amount)}</span>
                </div>
                <span className={styles.meter} aria-hidden><span className={`${styles.bar} ${styles[b.id]}`} style={{ width: `${(b.amount / peak) * 100}%` }} /></span>
              </li>
            ))}
          </ul>
          {r.oldest && (
            <Link href={invoiceHref(r.oldest.id, { pay: true })} className={`${styles.callout} ${styles.urgent}`}>
              <span>
                <strong>Oldest unpaid: INV-{r.oldest.number}, {r.oldest.customer}</strong>
                <small>Due {formatShort(r.oldest.dueDate)}, {daysBetween(r.oldest.dueDate, today)} {daysBetween(r.oldest.dueDate, today) === 1 ? "day" : "days"} late</small>
              </span>
              <ArrowRight size={16} />
            </Link>
          )}
        </>
      )}
    </Card>
  );
}

export function CustomersCard({ report: r }: { report: Report }) {
  const top = r.customers.slice(0, 5);
  return (
    <Card title="Top customers" className={styles.stretch}>
      {top.length === 0 ? <p className={styles.empty}>No invoices in this period.</p> : (
        <ul className={styles.rows}>
          {top.map((c) => (
            <li key={c.name}>
              <div className={styles.head}>
                <span className={styles.name}>{c.name}<small>{pct(c.invoiced, r.invoiced)}% of invoiced</small></span>
                <span className={styles.value}>{formatCurrency(c.invoiced)}</span>
              </div>
              <span className={styles.meter} aria-hidden><span className={`${styles.bar} ${styles.paid}`} style={{ width: `${pct(c.received, c.invoiced)}%` }} /></span>
              <small className={styles.foot}><span>{c.invoiced - c.received > 0.5 ? `${formatCurrency(c.invoiced - c.received)} still due` : "Paid in full"}</span><span>{pct(c.received, c.invoiced)}% collected</span></small>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function QuotesCard({ report: r }: { report: Report }) {
  const peak = Math.max(...r.funnel.map((f) => f.value), 1);
  const label = (id: string) => STATUS_OPTIONS.find((o) => o.id === id)?.label ?? id;
  return (
    <Card title="Quotations" className={styles.stretch}>
      {r.quotedCount === 0 ? <p className={styles.empty}>No quotations in this period.</p> : (
        <>
          <div className={styles.win}>
            <strong>{r.winRate === null ? "None decided" : `${r.winRate}%`}</strong>
            <span>{r.winRate === null ? "Mark quotations accepted or rejected to see your win rate." : `won, ${r.won} accepted out of ${r.decided} decided`}</span>
          </div>
          <ul className={styles.rows}>
            {r.funnel.filter((f) => f.count > 0).map((f) => (
              <li key={f.status}>
                <div className={styles.head}>
                  <span className={styles.name}>{label(f.status)}<small>{f.count} {f.count === 1 ? "quotation" : "quotations"}</small></span>
                  <span className={styles.value}>{formatCurrency(f.value)}</span>
                </div>
                <span className={styles.meter} aria-hidden><span className={`${styles.bar} ${styles[f.status]}`} style={{ width: `${(f.value / peak) * 100}%` }} /></span>
              </li>
            ))}
          </ul>
        </>
      )}
      {r.uninvoiced.count > 0 && (
        <Link href="/billing/new" className={styles.callout}>
          <span>
            <strong>{r.uninvoiced.count} accepted {r.uninvoiced.count === 1 ? "quotation has" : "quotations have"} no invoice</strong>
            <small>{formatCurrency(r.uninvoiced.value)} not billed yet</small>
          </span>
          <ArrowRight size={16} />
        </Link>
      )}
    </Card>
  );
}

export function ModesCard({ report: r }: { report: Report }) {
  const rows = r.modes.filter((m) => m.amount > 0).sort((a, b) => b.amount - a.amount);
  const total = rows.reduce((t, m) => t + m.amount, 0);
  // Each arc is a slice of a circle whose path length is 100, so a slice's length is simply its percentage.
  let from = 0;
  const arcs = rows.map((m) => {
    const share = (m.amount / total) * 100;
    const arc = { m, share, start: from };
    from += share;
    return arc;
  });
  const gap = arcs.length > 1 ? 0.9 : 0;
  return (
    <Card title="How you were paid" className={styles.stretch}>
      {rows.length === 0 ? <p className={styles.empty}>No payments recorded in this period.</p> : (
        <>
          <div className={styles.donutWrap}>
            <div className={styles.donut} role="img" aria-label={rows.map((m) => `${modeLabel(m.mode)} ${pct(m.amount, r.received)}%`).join(", ")}>
              <svg viewBox="0 0 100 100" aria-hidden>
                <circle className={styles.track} cx="50" cy="50" r="40" pathLength="100" />
                {arcs.map(({ m, share, start }) => (
                  <circle
                    key={m.mode}
                    className={`${styles.arc} ${styles[m.mode]}`}
                    cx="50" cy="50" r="40" pathLength="100"
                    strokeDasharray={`${Math.max(share - gap, 0.5)} ${100 - Math.max(share - gap, 0.5)}`}
                    strokeDashoffset={-(start + gap / 2)}
                  >
                    <title>{`${modeLabel(m.mode)}: ${formatCurrency(m.amount)}`}</title>
                  </circle>
                ))}
              </svg>
              <div className={styles.centre}>
                <small>Received</small>
                <strong>{formatCurrency(r.received)}</strong>
                <small>{r.paymentCount} {r.paymentCount === 1 ? "payment" : "payments"}</small>
              </div>
            </div>
          </div>
          <ul className={styles.legendList}>
            {rows.map((m) => (
              <li key={m.mode} className={styles.mode}>
                <span className={styles.name}><i className={`${styles.dot} ${styles[m.mode]}`} />{modeLabel(m.mode)}<small>{m.count} {m.count === 1 ? "payment" : "payments"}</small></span>
                <span className={styles.value}>{formatCurrency(m.amount)}<small>{pct(m.amount, r.received)}%</small></span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}
