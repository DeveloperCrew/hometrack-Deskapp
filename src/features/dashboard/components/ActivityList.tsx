import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./ActivityList.module.css";

export interface ActivityRow {
  id: string;
  href?: string;
  name: string;
  meta: string;
  /** Shows the meta line in red. */
  late?: boolean;
  amount: string;
  badge?: ReactNode;
}

interface Props { title: string; sub: string; empty: string; rows: ActivityRow[] }

/** The small titled card with one tappable row per item. Shared by every list on the dashboard. */
export function ActivityList({ title, sub, empty, rows }: Props) {
  return (
    <section className={styles.card}>
      <header className={styles.head}>
        <h2 className={styles.title}>{title}</h2>
        <span className={styles.sub}>{sub}</span>
      </header>
      {rows.length === 0 ? (
        <p className={styles.empty}>{empty}</p>
      ) : (
        <ul className={styles.list}>
          {rows.map((r) => {
            const body = (
              <>
                <div>
                  <p className={styles.name}>{r.name}</p>
                  <p className={`${styles.meta} ${r.late ? styles.late : ""}`}>{r.meta}</p>
                </div>
                <div className={styles.right}>
                  <span className={styles.amount}>{r.amount}</span>
                  {r.badge}
                </div>
              </>
            );
            return (
              <li key={r.id}>
                {r.href ? <Link href={r.href} className={styles.row}>{body}</Link> : <div className={styles.row}>{body}</div>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
