import type { ReactNode } from "react";
import styles from "./FormSection.module.css";

/** A list of setting rows separated by hairlines. Rows adapt to the width of the list, not the screen. */
export function SettingRows({ children }: { children: ReactNode }) {
  return <div className={styles.rows}>{children}</div>;
}

/** One setting: its name and a short reason on the left, the control on the right. */
export function SettingRow({ title, description, invalid, top, children }: { title: string; description?: string; invalid?: boolean; top?: boolean; children: ReactNode }) {
  return (
    <div className={`${styles.row} ${top ? styles.top : ""}`}>
      <div className={styles.intro}>
        <p className={styles.title}>{title}</p>
        {description && <p className={`${styles.description} ${invalid ? styles.invalid : ""}`}>{description}</p>}
      </div>
      <div className={styles.control}>{children}</div>
    </div>
  );
}
