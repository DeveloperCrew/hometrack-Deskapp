import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import styles from "./Field.module.css";

interface Common { label: string; hint?: string; /** Keep the label for screen readers only, when the surrounding layout already shows it. */ hideLabel?: boolean }

export function TextField({ label, hint, hideLabel, ...props }: Common & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={styles.field}>
      <span className={hideLabel ? styles.srOnly : styles.label}>{label}</span>
      <input className={styles.input} {...props} />
      {hint && <span className={styles.hint}>{hint}</span>}
    </label>
  );
}

export function TextArea({ label, hint, hideLabel, ...props }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className={styles.field}>
      <span className={hideLabel ? styles.srOnly : styles.label}>{label}</span>
      <textarea className={`${styles.input} ${styles.area}`} {...props} />
      {hint && <span className={styles.hint}>{hint}</span>}
    </label>
  );
}
