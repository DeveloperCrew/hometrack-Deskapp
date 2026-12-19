import { TextField } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { initials } from "@/lib/initials";
import { SettingRow, SettingRows } from "../FormSection";
import { AvatarPicker } from "../AvatarPicker";
import type { SectionProps } from "../../types";
import styles from "./Sections.module.css";

export function AdminSection({ draft, setAdmin }: SectionProps) {
  const toast = useToast();
  const a = draft.admin;
  return (
    <div className={styles.split}>
      <SettingRows>
        <SettingRow title="Profile photo" description="Shown in the top bar. Square photos look best. Without one, your initials are shown." top>
          <AvatarPicker name={a.name} value={a.photo} onChange={(photo) => setAdmin({ photo })} onError={(m) => toast(m, "error")} />
        </SettingRow>
        <SettingRow title="Full name" description="Shown in the top bar. This is not printed on documents.">
          <TextField label="Full name" hideLabel value={a.name} onChange={(e) => setAdmin({ name: e.target.value })} autoComplete="name" />
        </SettingRow>
        <SettingRow title="Role" description="A short title under your name, for example Owner or Accountant.">
          <TextField label="Role" hideLabel value={a.role} onChange={(e) => setAdmin({ role: e.target.value })} />
        </SettingRow>
        <SettingRow title="Email" description="Your own email for this account.">
          <TextField label="Email" hideLabel type="email" inputMode="email" value={a.email} onChange={(e) => setAdmin({ email: e.target.value })} autoComplete="email" />
        </SettingRow>
        <SettingRow title="Phone" description="Your own phone number for this account.">
          <TextField label="Phone" hideLabel type="tel" inputMode="tel" value={a.phone} onChange={(e) => setAdmin({ phone: e.target.value })} autoComplete="tel" />
        </SettingRow>
      </SettingRows>
      <aside className={styles.aside} aria-label="Top bar preview">
        <div className={styles.profileCard}>
          <p className={styles.profileLabel}>How it looks in the top bar</p>
          <div className={styles.profileUser}>
            <span className={styles.profileAvatar}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {a.photo ? <img src={a.photo} alt="" /> : initials(a.name || "Owner")}
            </span>
            <span className={styles.profileText}><strong>{a.name.trim() || "Owner"}</strong><small>{a.role.trim() || "Owner"}</small></span>
          </div>
        </div>
      </aside>
    </div>
  );
}
