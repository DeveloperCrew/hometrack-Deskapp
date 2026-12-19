import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextArea, TextField } from "@/components/ui/Field";
import { ChoiceGroup } from "@/features/billing/components/ChoiceGroup";
import { DEFAULT_SETTINGS } from "@/services/settings.service";
import { PdfOptionsCard } from "../PdfOptionsCard";
import { TermsLibrary } from "../TermsLibrary";
import type { SectionProps } from "../../types";
import styles from "./Sections.module.css";

const VALID = [{ id: "15", label: "15 days" }, { id: "30", label: "30 days" }, { id: "45", label: "45 days" }, { id: "60", label: "60 days" }];
const clampDays = (v: string) => Math.min(365, Math.max(0, Math.round(Number(v) || 0)));
const pick = (opts: { id: string }[], n: number) => (opts.some((o) => o.id === String(n)) ? String(n) : null);

export function QuotationSection(p: SectionProps) {
  const { draft, setDefaults } = p;
  const d = draft.defaults;
  return (
    <div className={styles.cols2}>
      <div className={styles.pane}>
        <Card title="Quotation defaults">
          <p className={styles.lead}>Used when you start a new quotation. You can still change them on each one.</p>
          <div className={styles.rows}>
            <div className={styles.row}>
              <div><p className={styles.rowTitle}>Quotation validity</p><p className={styles.rowHint}>How long a quotation stays open</p></div>
              <div className={styles.control}>
                <ChoiceGroup label="Quotation validity" value={pick(VALID, d.quoteValidDays)} options={VALID} onChange={(v) => setDefaults({ quoteValidDays: Number(v) })} />
                <TextField label="Custom days" type="number" min={1} max={365} value={d.quoteValidDays} onChange={(e) => setDefaults({ quoteValidDays: clampDays(e.target.value) })} />
              </div>
            </div>
          </div>
        </Card>
        <Card title="Standard terms and conditions">
          <p className={styles.lead}>One term per line. Each line prints as a bullet on quotations.</p>
          <TextArea label="Terms" rows={12} value={d.terms} onChange={(e) => setDefaults({ terms: e.target.value })} />
          <Button variant="ghost" className={styles.inline} onClick={() => setDefaults({ terms: DEFAULT_SETTINGS.defaults.terms })}><RotateCcw size={15} /> Restore original terms</Button>
        </Card>
      </div>
      <div className={styles.pane}>
        <TermsLibrary kind="quotation" draft={draft} setTemplates={p.setTemplates} />
        <PdfOptionsCard doc="quotation" draft={draft} setPdf={p.setPdf} />
      </div>
    </div>
  );
}
