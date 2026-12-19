import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TextArea } from "@/components/ui/Field";
import { settingsService } from "@/services/settings.service";
import { TermsPicker } from "@/features/settings/components/TermsPicker";
import type { StepProps } from "../types";
import styles from "./StepForm.module.css";

export function StepTerms({ draft, onChange, bare }: StepProps) {
  return (
    <>
      {!bare && <>
        <h2 className={styles.heading}>Terms and conditions</h2>
        <p className={styles.lead}>Your standard terms (from Settings) are filled in. Edit freely, one term per line. Each line prints as a bullet.</p>
      </>}
      <TextArea label="Terms and conditions" rows={10} value={draft.terms} onChange={(e) => onChange({ terms: e.target.value })} />
      <Button variant="ghost" className={styles.add} onClick={() => onChange({ terms: settingsService.get().defaults.terms })}><RotateCcw size={15} /> Reset to standard terms</Button>
      <TermsPicker kind="quotation" onReplace={(terms) => onChange({ terms })} onAdd={(terms) => onChange({ terms: [draft.terms.trim(), terms].filter(Boolean).join("\n") })} />
    </>
  );
}
