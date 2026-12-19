import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextArea, TextField } from "@/components/ui/Field";
import { Switch } from "@/components/ui/Switch";
import { DEFAULT_SETTINGS } from "@/services/settings.service";
import { PaperPreview } from "../PaperPreview";
import type { SectionProps } from "../../types";
import styles from "./Sections.module.css";

export function FirstPageSection({ draft, setFirstPage }: SectionProps) {
  const f = draft.firstPage;
  return (
    <div className={styles.split}>
      <div className={styles.pane}>
        <Card title="Cover letter">
          <p className={styles.lead}>The letter customers read before the price list. The preview updates as you type.</p>
          <div className={styles.stack}>
            <div className={styles.grid}>
              <TextField label="Default subject" hint="Pre-filled on each new quotation" value={f.subject} onChange={(e) => setFirstPage({ subject: e.target.value })} />
              <TextField label="Greeting" value={f.salutation} onChange={(e) => setFirstPage({ salutation: e.target.value })} />
            </div>
            <TextArea label="Letter" rows={9} hint="One paragraph per line. Use {company}, {phone} and {email} to fill in your details." value={f.body} onChange={(e) => setFirstPage({ body: e.target.value })} />
            <TextArea label="Closing lines" rows={3} hint="One per line, printed after the letter" value={f.closing} onChange={(e) => setFirstPage({ closing: e.target.value })} />
          </div>
        </Card>
        <Card title="Page extras">
          <div className={styles.stack}>
            <Switch label="Show company name and phone under the closing" hint={`Prints “For ${draft.business.name || "your company"}” and your mobile number`} checked={f.showSignOff} onChange={(v) => setFirstPage({ showSignOff: v })} />
            <div className={styles.rule} />
            <Switch label="Show client logos" hint="The strip at the bottom of the page" checked={f.showClients} onChange={(v) => setFirstPage({ showClients: v })} />
            {f.showClients && <TextField label="Client logos heading" value={f.clientsTitle} onChange={(e) => setFirstPage({ clientsTitle: e.target.value })} />}
          </div>
          <Button variant="ghost" className={styles.inline} onClick={() => setFirstPage({ ...DEFAULT_SETTINGS.firstPage, logo: f.logo, clientsImage: f.clientsImage, signature: f.signature })}><RotateCcw size={15} /> Restore original wording</Button>
        </Card>
      </div>
      <div className={styles.aside}><PaperPreview settings={draft} mode="cover" /></div>
    </div>
  );
}
