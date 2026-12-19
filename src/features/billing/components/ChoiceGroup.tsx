import styles from "./ChoiceGroup.module.css";

interface Props<T extends string> {
  label: string;
  options: { id: T; label: string }[];
  value: T | null;
  onChange: (id: T) => void;
}

/** One-of-few picker. Looks like a segmented control, behaves like radio buttons. */
export function ChoiceGroup<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <div className={styles.group} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={o.id === value} className={`${styles.option} ${o.id === value ? styles.on : ""}`} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
