import { BRAND_FILES, fillPlaceholders } from "@/services/settings.service";
import type { AppSettings } from "@/types/settings";
import styles from "./PaperPreview.module.css";

interface Props {
  settings: AppSettings;
  /** "cover" shows the real letter. "frame" shows placeholder lines so header and footer stand out. */
  mode: "cover" | "frame";
}

/** A small A4 sheet that mirrors the printed quotation, so edits can be judged before saving. */
export function PaperPreview({ settings: { business: b, firstPage: f }, mode }: Props) {
  const lines = (t: string) => fillPlaceholders(t, b).split("\n").filter((l) => l.trim());
  return (
    <figure className={styles.wrap} aria-label="Quotation preview">
      <figcaption className={styles.caption}>Preview<small>A4 quotation</small></figcaption>
      <div className={styles.stage}>
      <div className={styles.paper}>
        <div className={styles.head}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={f.logo || BRAND_FILES.logo} alt="" />
          <strong>QUOTATION</strong>
        </div>
        <div className={styles.body}>
          <p className={styles.to}>QUOTATION TO:<br /><b>Customer name</b></p>
          <p className={styles.subject}>Subject: {f.subject || "Quotation"}</p>
          {mode === "cover" ? (
            <>
              {f.salutation.trim() && <p>{f.salutation}</p>}
              {lines(f.body).map((l, n) => <p key={n}>{l}</p>)}
              {lines(f.closing).map((l, n) => <p key={`c${n}`}>{l}</p>)}
              {f.showSignOff && <p><b>For {b.name}</b><br />Mob: {b.phone}</p>}
              {f.showClients && (
                <div className={styles.clients}>
                  <b>{f.clientsTitle}</b>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.clientsImage || BRAND_FILES.clientsImage} alt="" />
                </div>
              )}
            </>
          ) : (
            <div className={styles.skeleton} aria-hidden><i /><i /><i /><i style={{ width: "60%" }} /></div>
          )}
        </div>
        <div className={styles.foot}>
          {mode === "frame" && <span className={styles.sign}>{b.signatory}</span>}
          {[b.phone, b.email, b.address].filter(Boolean).join("   ·   ")}
        </div>
      </div>
      </div>
      <p className={styles.note}>{mode === "cover" ? "Updates as you type." : "Header, footer and signature as customers see them."}</p>
    </figure>
  );
}
