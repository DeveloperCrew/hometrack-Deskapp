import { TextArea, TextField } from "@/components/ui/Field";
import { SettingRow, SettingRows } from "../FormSection";
import { PaperPreview } from "../PaperPreview";
import type { SectionProps } from "../../types";
import styles from "./Sections.module.css";

export function BusinessSection({ draft, setBusiness }: SectionProps) {
  const b = draft.business;
  return (
    <div className={styles.split}>
      <SettingRows>
        <SettingRow title="Business name" description={b.name.trim() ? "Printed at the top of every quotation and invoice." : "Required. Printed on every document."} invalid={!b.name.trim()}>
          <TextField label="Business name" hideLabel value={b.name} onChange={(e) => setBusiness({ name: e.target.value })} aria-invalid={!b.name.trim()} required />
        </SettingRow>
        <SettingRow title="Tagline" description="Optional. A short line under the name.">
          <TextField label="Tagline" hideLabel value={b.tagline} onChange={(e) => setBusiness({ tagline: e.target.value })} />
        </SettingRow>
        <SettingRow title="Phone" description={b.phone.trim() ? "Printed in the footer so customers can reach you." : "Required. Printed in the footer."} invalid={!b.phone.trim()}>
          <TextField label="Phone" hideLabel type="tel" inputMode="tel" value={b.phone} onChange={(e) => setBusiness({ phone: e.target.value })} aria-invalid={!b.phone.trim()} required />
        </SettingRow>
        <SettingRow title="Email" description="Printed in the footer next to your phone number.">
          <TextField label="Email" hideLabel type="email" inputMode="email" value={b.email} onChange={(e) => setBusiness({ email: e.target.value })} />
        </SettingRow>
        <SettingRow title="Address" description="Shown in the footer. Use a new line for each part." top>
          <TextArea label="Address" hideLabel rows={3} value={b.address} onChange={(e) => setBusiness({ address: e.target.value })} />
        </SettingRow>
        <SettingRow title="Authorised signatory" description="Name printed under the signature. The signature image is set in Brand images.">
          <TextField label="Authorised signatory" hideLabel value={b.signatory} onChange={(e) => setBusiness({ signatory: e.target.value })} />
        </SettingRow>
      </SettingRows>
      <div className={styles.aside}><PaperPreview settings={draft} mode="frame" /></div>
    </div>
  );
}
