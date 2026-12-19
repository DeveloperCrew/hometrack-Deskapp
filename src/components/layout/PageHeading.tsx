import type { ReactNode } from "react";
import styles from "./PageHeading.module.css";

interface Props { title: string; description?: string; action?: ReactNode }

/** Title and one-line description on the page background, with the page's main action on the right. */
export function PageHeading({ title, description, action }: Props) {
  return (
    <header className={styles.heading}>
      <div className={styles.text}>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.sub}>{description}</p>}
      </div>
      {action && <div className={styles.action} data-print-hide>{action}</div>}
    </header>
  );
}
