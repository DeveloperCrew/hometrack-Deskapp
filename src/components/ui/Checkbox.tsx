"use client";

import { useEffect, useRef } from "react";
import styles from "./Checkbox.module.css";

interface Props { checked: boolean; indeterminate?: boolean; onChange: () => void; label: string }

/** Square checkbox for table rows. `indeterminate` is the "some rows selected" dash on the header box. */
export function Checkbox({ checked, indeterminate = false, onChange, label }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = indeterminate; }, [indeterminate]);
  return <input ref={ref} type="checkbox" className={styles.box} checked={checked} onChange={onChange} aria-label={label} />;
}
