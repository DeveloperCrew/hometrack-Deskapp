import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextField } from "@/components/ui/Field";
import { Switch } from "@/components/ui/Switch";
import { DEFAULT_PDF } from "@/services/settings.service";
import type { SectionProps } from "../types";
import styles from "./sections/Sections.module.css";

const SWATCHES = ["#ff8427", "#1f6feb", "#1f9d63", "#7c3aed", "#d1344b", "#02130d"];

/** Look of the printed PDF: accent colour, closing lines and which blocks are printed. */
export function PdfOptionsCard({ doc, draft, setPdf }: Pick<SectionProps, "draft" | "setPdf"> & { doc: "quotation" | "billing" }) {
  const p = draft.pdf[doc];
  const set = (patch: Partial<typeof p>) => setPdf(doc, patch);
  return (
    <Card title="PDF layout">
      <p className={styles.lead}>{doc === "quotation" ? "How quotations look when printed or saved as PDF." : "How invoices and receipts look when printed or saved as PDF."}</p>
      <div className={styles.stack}>
        <div className={styles.accent}>
          <span className={styles.rowTitle}>Accent colour</span>
          <div className={styles.swatches}>
            {SWATCHES.map((c) => (
              <button key={c} type="button" className={`${styles.swatch} ${p.accent.toLowerCase() === c ? styles.swatchOn : ""}`} style={{ background: c }} aria-label={`Use ${c}`} aria-pressed={p.accent.toLowerCase() === c} onClick={() => set({ accent: c })} />
            ))}
            <input type="color" className={styles.colorInput} value={p.accent} aria-label="Custom accent colour" onChange={(e) => set({ accent: e.target.value })} />
          </div>
        </div>
        <TextField label="Thank-you line" hint="Printed above the signature" value={p.thanksLine} onChange={(e) => set({ thanksLine: e.target.value })} />
        <TextField label="Footer note" hint="Small line under the contact details. Leave empty for none." value={p.footerNote} onChange={(e) => set({ footerNote: e.target.value })} />
        <div className={styles.rule} />
        <Switch label="Show signature" checked={p.showSignature} onChange={(v) => set({ showSignature: v })} />
        <Switch label="Show contact details in footer" checked={p.showContact} onChange={(v) => set({ showContact: v })} />
        <Switch label="Show terms and conditions" checked={p.showTerms} onChange={(v) => set({ showTerms: v })} />
        {doc === "billing" && <Switch label="Show how to pay (bank and UPI)" checked={p.showBank} onChange={(v) => set({ showBank: v })} />}
      </div>
      <Button variant="ghost" className={styles.inline} onClick={() => set({ ...DEFAULT_PDF })}><RotateCcw size={15} /> Restore PDF defaults</Button>
    </Card>
  );
}
