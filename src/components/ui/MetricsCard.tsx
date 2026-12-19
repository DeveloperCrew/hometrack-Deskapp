import type { CSSProperties, ReactNode } from "react";
import styles from "./MetricsCard.module.css";

export interface Metric { label: string; value: string; note?: string; late?: boolean }

interface Props {
  metrics: Metric[];
  /** Left side of the row under the figures, usually <CardTabs>. */
  tabs?: ReactNode;
  /** Right side of that row: period picker, search. */
  filters?: ReactNode;
  /** Extra full-width row at the bottom: a second filter, custom dates. */
  below?: ReactNode;
}

/** One card: the big figures on top, tabs and filters attached underneath. Used on every overview screen. */
export function MetricsCard({ metrics, tabs, filters, below }: Props) {
  return (
    <section className={styles.card}>
      <div className={styles.strip} style={{ "--n": metrics.length } as CSSProperties}>
        {metrics.map((m) => (
          <div key={m.label} className={styles.item}>
            <p className={styles.label}>{m.label}</p>
            <p className={styles.num}>{m.value}</p>
            {m.note && <p className={`${styles.note} ${m.late ? styles.late : ""}`}>{m.note}</p>}
          </div>
        ))}
      </div>
      {(tabs || filters) && (
        <div className={styles.bar} data-print-hide>
          {tabs ? <div className={styles.tabsSlot}>{tabs}</div> : <span />}
          {filters && <div className={styles.filters}>{filters}</div>}
        </div>
      )}
      {below && <div className={styles.below} data-print-hide>{below}</div>}
    </section>
  );
}

interface TabItem<T extends string> { id: T; label: string; count?: number; alert?: boolean }

export function CardTabs<T extends string>({ label, value, onChange, items }: { label: string; value: T; onChange: (id: T) => void; items: TabItem<T>[] }) {
  return (
    <nav className={styles.tabs} role="tablist" aria-label={label}>
      {items.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id} className={`${styles.tab} ${value === t.id ? styles.tabOn : ""}`} onClick={() => onChange(t.id)}>
          {t.label}
          {t.count !== undefined && <span className={`${styles.count} ${t.alert ? styles.countLate : ""}`}>{t.count}</span>}
        </button>
      ))}
    </nav>
  );
}
