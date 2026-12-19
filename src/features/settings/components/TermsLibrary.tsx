import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextArea, TextField } from "@/components/ui/Field";
import { newTemplateId } from "@/services/settings.service";
import type { SectionProps } from "../types";
import styles from "./sections/Sections.module.css";

/** Saved sets of terms for one kind of document, e.g. "Installation only" or "AMC". */
export function TermsLibrary({ kind, draft, setTemplates }: Pick<SectionProps, "draft" | "setTemplates"> & { kind: "quotation" | "invoice" }) {
  const all = draft.termTemplates;
  const mine = all.filter((t) => t.kind === kind);
  const patch = (id: string, p: Partial<(typeof all)[number]>) => setTemplates(all.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const noun = kind === "quotation" ? "quotation" : "invoice";
  return (
    <Card title="Saved terms">
      <p className={styles.lead}>Keep ready-made sets of terms and drop one into any {noun} with one click.</p>
      <div className={styles.stack}>
        {mine.length === 0 && <p className={styles.rowHint}>No saved sets yet.</p>}
        {mine.map((t) => (
          <div key={t.id} className={styles.template}>
            <div className={styles.templateHead}>
              <TextField label="Name" value={t.name} placeholder="e.g. Installation only" onChange={(e) => patch(t.id, { name: e.target.value })} />
              <Button variant="ghost" aria-label={`Delete ${t.name || "set"}`} onClick={() => setTemplates(all.filter((x) => x.id !== t.id))}><Trash2 size={15} /></Button>
            </div>
            <TextArea label="Terms" rows={5} hint="One per line" value={t.lines} onChange={(e) => patch(t.id, { lines: e.target.value })} />
          </div>
        ))}
      </div>
      <Button variant="ghost" className={styles.inline} onClick={() => setTemplates([...all, { id: newTemplateId(), name: "", kind, lines: "" }])}><Plus size={15} /> New set</Button>
    </Card>
  );
}
