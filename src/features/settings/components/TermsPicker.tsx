"use client";

import { useState } from "react";
import { useSettings } from "@/hooks/useSettings";
import { Button } from "@/components/ui/Button";
import styles from "./TermsPicker.module.css";

interface Props {
  kind: "quotation" | "invoice";
  /** Receives the saved set's lines. Replace swaps the current terms, add appends them. */
  onReplace: (lines: string) => void;
  onAdd: (lines: string) => void;
}

/** Drops a saved set of terms (from Settings) into a quotation or invoice. Renders nothing if none are saved. */
export function TermsPicker({ kind, onReplace, onAdd }: Props) {
  const sets = useSettings().termTemplates.filter((t) => t.kind === kind);
  const [id, setId] = useState("");
  if (!sets.length) return null;
  const chosen = sets.find((t) => t.id === id);
  return (
    <div className={styles.row}>
      <label className={styles.pick}>
        <span>Saved terms</span>
        <select value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Choose a set…</option>
          {sets.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      <Button variant="ghost" disabled={!chosen} onClick={() => chosen && onReplace(chosen.lines)}>Replace</Button>
      <Button variant="ghost" disabled={!chosen} onClick={() => chosen && onAdd(chosen.lines)}>Add</Button>
    </div>
  );
}
