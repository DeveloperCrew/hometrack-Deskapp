import { formatCompact, formatCurrency } from "@/lib/format";
import type { MonthBar } from "../compute";
import styles from "./MonthlyChart.module.css";

const W = 640, H = 250, L = 54, R = 8, T = 12, B = 30;
const PLOT_W = W - L - R, PLOT_H = H - T - B;

/** Rounds the top of the scale so the four gridlines land on tidy numbers. */
function niceMax(v: number) {
  const mag = 10 ** Math.floor(Math.log10(v));
  const norm = v / mag;
  return (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 4 ? 4 : norm <= 8 ? 8 : 10) * mag;
}

export function MonthlyChart({ months }: { months: MonthBar[] }) {
  const top = Math.max(...months.flatMap((m) => [m.invoiced, m.received]), 0);
  if (top === 0) return <p className={styles.empty}>No invoices or payments in these months yet.</p>;

  const max = niceMax(top);
  const ticks = [0, 1, 2, 3, 4].map((n) => (max / 4) * n);
  const y = (v: number) => T + PLOT_H - (v / max) * PLOT_H;
  const group = PLOT_W / months.length;
  const bar = Math.min(24, group * 0.3);
  const height = (v: number) => (v > 0 ? Math.max(2, (v / max) * PLOT_H) : 0);

  return (
    <>
      <svg className={styles.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Bars comparing the amount invoiced and the amount received in each month">
        {ticks.map((t) => (
          <g key={t}>
            <line className={styles.grid} x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
            <text className={styles.tick} x={L - 8} y={y(t)} dy="0.32em" textAnchor="end">{t === 0 ? "0" : `₹${formatCompact(t)}`}</text>
          </g>
        ))}
        {months.map((m, n) => {
          const cx = L + group * n + group / 2;
          return (
            <g key={m.key}>
              <rect className={styles.invoiced} x={cx - bar - 2} y={y(m.invoiced)} width={bar} height={height(m.invoiced)} rx={3}>
                <title>{`${m.label}: invoiced ${formatCurrency(m.invoiced)}`}</title>
              </rect>
              <rect className={styles.received} x={cx + 2} y={y(m.received)} width={bar} height={height(m.received)} rx={3}>
                <title>{`${m.label}: received ${formatCurrency(m.received)}`}</title>
              </rect>
              <text className={`${styles.month} ${m.current ? styles.now : ""}`} x={cx} y={H - 9} textAnchor="middle">{m.label}</text>
            </g>
          );
        })}
      </svg>
      <table className={styles.sr}>
        <caption>Invoiced and received by month</caption>
        <thead><tr><th>Month</th><th>Invoiced</th><th>Received</th></tr></thead>
        <tbody>{months.map((m) => <tr key={m.key}><td>{m.label}</td><td>{formatCurrency(m.invoiced)}</td><td>{formatCurrency(m.received)}</td></tr>)}</tbody>
      </table>
    </>
  );
}
