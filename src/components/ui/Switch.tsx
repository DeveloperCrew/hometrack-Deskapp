import type { InputHTMLAttributes } from "react";
import styles from "./Switch.module.css";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** On/off setting. A real checkbox underneath, so keyboard and screen readers work. */
export function Switch({ label, hint, checked, onChange, ...props }: Props) {
  return (
    <label className={styles.row}>
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {hint && <span className={styles.hint}>{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className={styles.input} checked={checked} onChange={(e) => onChange(e.target.checked)} {...props} />
      <span className={styles.track} aria-hidden><span className={styles.thumb} /></span>
    </label>
  );
}
