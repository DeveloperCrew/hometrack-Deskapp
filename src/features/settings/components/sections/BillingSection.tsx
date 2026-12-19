import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextArea, TextField } from "@/components/ui/Field";
import { ChoiceGroup } from "@/features/billing/components/ChoiceGroup";
import { formatBank } from "@/lib/document-options";
import { DEFAULT_SETTINGS } from "@/services/settings.service";
import { PdfOptionsCard } from "../PdfOptionsCard";
import { TermsLibrary } from "../TermsLibrary";
import type { SectionProps } from "../../types";
import styles from "./Sections.module.css";

const DUE = [{ id: "0", label: "On receipt" }, { id: "7", label: "7 days" }, { id: "15", label: "15 days" }, { id: "30", label: "30 days" }];
const pick = (opts: { id: string }[], n: number) => (opts.some((o) => o.id === String(n)) ? String(n) : null);

export function BillingSection(p: SectionProps) {
  const { draft, setDefaults, setBank } = p;
  const d = draft.defaults;
  const b = draft.bank;
  const text = (k: keyof typeof b) => ({ value: b[k], onChange: (e: { target: { value: string } }) => setBank({ [k]: e.target.value }) });
  return (
    <div className={styles.cols2}>
      <div className={styles.pane}>
        <Card title="Invoice defaults">
          <p className={styles.lead}>Used when you start a new invoice. You can still change them on each one.</p>
          <div className={styles.rows}>
            <div className={styles.row}>
              <div><p className={styles.rowTitle}>Invoice payment due</p><p className={styles.rowHint}>Counted from the invoice date</p></div>
              <div className={styles.control}>
                <ChoiceGroup label="Invoice payment due" value={pick(DUE, d.invoiceDueDays)} options={DUE} onChange={(v) => setDefaults({ invoiceDueDays: Number(v) })} />
              </div>
            </div>
          </div>
        </Card>
        <Card title="Bank details">
          <p className={styles.lead}>Printed under “How to pay” on invoices and pre-filled on each new one.</p>
          <div className={styles.grid}>
            <TextField label="Account name" {...text("accountName")} />
            <TextField label="Bank" {...text("bankName")} />
            <TextField label="Account number" inputMode="numeric" {...text("accountNumber")} />
            <TextField label="IFSC" {...text("ifsc")} />
            <TextField label="Branch" {...text("branch")} />
            <TextField label="UPI ID" {...text("upiId")} />
            <div className={styles.wide}><TextArea label="Other payment lines" rows={2} hint="Optional. One per line." {...text("other")} /></div>
          </div>
          {formatBank(b) && <pre className={styles.bankPreview}>{formatBank(b)}</pre>}
        </Card>
        <Card title="Standard invoice terms">
          <p className={styles.lead}>One term per line. Pre-filled on each new invoice.</p>
          <TextArea label="Terms" rows={6} value={d.invoiceTerms} onChange={(e) => setDefaults({ invoiceTerms: e.target.value })} />
          <Button variant="ghost" className={styles.inline} onClick={() => setDefaults({ invoiceTerms: DEFAULT_SETTINGS.defaults.invoiceTerms })}><RotateCcw size={15} /> Restore original terms</Button>
        </Card>
      </div>
      <div className={styles.pane}>
        <TermsLibrary kind="invoice" draft={draft} setTemplates={p.setTemplates} />
        <PdfOptionsCard doc="billing" draft={draft} setPdf={p.setPdf} />
      </div>
    </div>
  );
}
