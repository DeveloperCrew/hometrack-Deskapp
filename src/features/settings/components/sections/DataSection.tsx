import { useRef, useState } from "react";
import { Database, Download, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { clearAllData, exportBackup, importBackup } from "@/services/settings.service";
import styles from "./Sections.module.css";

export function DataSection({ onRestored }: { onRestored: () => void }) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirming, setConfirming] = useState(false);

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportBackup()], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `hometrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Backup downloaded");
  };

  const restore = async (file: File | undefined) => {
    if (!file) return;
    try {
      importBackup(await file.text());
      onRestored();
      toast("Backup restored");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not read that file", "error");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const wipe = () => {
    clearAllData();
    setConfirming(false);
    onRestored();
    toast("All data cleared. The app is now empty.", "info");
  };

  return (
    <>
      <p className={styles.note}>Everything is stored in this browser only. Download a backup before clearing browser data or switching computers.</p>
      <div className={styles.actions}>
        <section className={styles.action}>
          <div className={styles.actionHead}>
            <span className={styles.actionIcon}><Download size={18} /></span>
            <h2 className={styles.rowTitle}>Back up</h2>
            <p className={styles.rowHint}>Quotations, invoices and settings in one file.</p>
          </div>
          <Button variant="ghost" onClick={download}><Download size={16} /> Download backup</Button>
        </section>

        <section className={styles.action}>
          <div className={styles.actionHead}>
            <span className={styles.actionIcon}><Upload size={18} /></span>
            <h2 className={styles.rowTitle}>Restore</h2>
            <p className={styles.rowHint}>Replaces what is stored here with the backup file.</p>
          </div>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => restore(e.target.files?.[0])} />
          <Button variant="ghost" onClick={() => fileRef.current?.click()}><Database size={16} /> Choose backup file</Button>
        </section>

        <section className={`${styles.action} ${styles.danger}`}>
          <div className={styles.actionHead}>
            <span className={styles.actionIcon}><Trash2 size={18} /></span>
            <h2 className={styles.rowTitle}>Clear all data</h2>
            <p className={styles.rowHint}>Deletes every quotation, invoice, receipt and setting stored in this browser. Cannot be undone, so download a backup first.</p>
          </div>
          {confirming ? (
            <div className={styles.confirm}>
              <Button variant="ghost" onClick={() => setConfirming(false)}>Keep my data</Button>
              <button type="button" className={styles.destroy} onClick={wipe}><Trash2 size={15} /> Yes, delete everything</button>
            </div>
          ) : (
            <button type="button" className={styles.destroyGhost} onClick={() => setConfirming(true)}><Trash2 size={15} /> Clear all data…</button>
          )}
        </section>
      </div>
    </>
  );
}
