import type { ButtonHTMLAttributes, ReactNode } from "react";
import { X } from "lucide-react";
import styles from "./BulkBar.module.css";

interface Props { count: number; noun: string; onClear: () => void; children: ReactNode }

/** Appears at the top of a table card while rows are ticked. Put <BulkButton>s inside. */
export function BulkBar({ count, noun, onClear, children }: Props) {
  return (
    <div className={styles.bar} role="region" aria-label="Bulk actions" data-print-hide>
      <span className={styles.count} aria-live="polite">{count} {noun}{count === 1 ? "" : "s"} selected</span>
      <div className={styles.actions}>{children}</div>
      <button type="button" className={styles.clear} onClick={onClear}><X size={14} /> Clear</button>
    </div>
  );
}

export function BulkButton({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`${styles.act} ${className}`} {...props} />;
}

/** Small caption in front of a group of BulkButtons, e.g. "Mark as". */
export const BulkLabel = ({ children }: { children: ReactNode }) => <span className={styles.label}>{children}</span>;
