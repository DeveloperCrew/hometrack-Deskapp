import { formatCompact } from "@/lib/format";
import styles from "./RevenueChart.module.css";

interface Props { data: { label: string; value: number }[] }

const W = 340, H = 190, TOP = 26, BOTTOM = 26;

export function RevenueChart({ data }: Props) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const slot = W / data.length;
  const barW = 36;
  const last = data.length - 1;
  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <section className={styles.card}>
      <header className={styles.head}>
        <h2 className={styles.title}>Revenue by month</h2>
        <span className={styles.sub}>Last 6 months, ₹{formatCompact(total)}</span>
      </header>
      <svg viewBox={`0 0 ${W} ${H}`} className={styles.chart} role="img" aria-label="Payments received by month">
        {data.map((d, i) => {
          const h = Math.max(6, (d.value / max) * (H - TOP - BOTTOM));
          const x = i * slot + (slot - barW) / 2;
          const y = H - BOTTOM - h;
          return (
            <g key={d.label}>
              <text x={x + barW / 2} y={y - 7} className={styles.value} textAnchor="middle">₹{formatCompact(d.value)}</text>
              <rect x={x} y={y} width={barW} height={h} rx={9} className={i === last ? styles.barActive : styles.bar} />
              <text x={x + barW / 2} y={H - 7} className={styles.label} textAnchor="middle">{d.label}</text>
            </g>
          );
        })}
      </svg>
      <ul className={styles.legend}>
        <li><i className={styles.dot} /> Earlier months</li>
        <li><i className={`${styles.dot} ${styles.dotActive}`} /> Latest month</li>
      </ul>
    </section>
  );
}
