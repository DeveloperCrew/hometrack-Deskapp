import { Check } from "lucide-react";
import styles from "./Stepper.module.css";

interface StepperProps {
  steps: string[];
  current: number;
  /** When given, steps become buttons. Return false from canSelect to lock a step. */
  onSelect?: (index: number) => void;
  canSelect?: (index: number) => boolean;
}

export function Stepper({ steps, current, onSelect, canSelect = () => true }: StepperProps) {
  return (
    <ol className={styles.list}>
      {steps.map((label, i) => {
        const state = i < current ? styles.done : i === current ? styles.active : "";
        const content = (
          <>
            <span className={styles.dot}>{i < current ? <Check size={14} strokeWidth={3} /> : i + 1}</span>
            <span className={styles.label}>{label}</span>
          </>
        );
        return (
          <li key={label} className={`${styles.step} ${state}`} aria-current={i === current ? "step" : undefined}>
            {onSelect ? (
              <button type="button" className={styles.hit} disabled={i === current || !canSelect(i)} onClick={() => onSelect(i)}>{content}</button>
            ) : content}
          </li>
        );
      })}
    </ol>
  );
}
