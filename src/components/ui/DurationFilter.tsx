"use client";

import { ChoiceGroup } from "@/features/billing/components/ChoiceGroup";
import { TextField } from "@/components/ui/Field";
import type { Duration } from "@/hooks/useDuration";
import { DURATIONS } from "@/lib/duration";
import styles from "./DurationFilter.module.css";

/** All time / Weekly / Monthly / Yearly / Custom, with the dates it covers written beside it. */
export function DurationFilter({ d }: { d: Duration }) {
  return (
    <div className={styles.wrap}>
      {d.caption && <span className={styles.caption}>{d.caption}</span>}
      <ChoiceGroup label="Duration" value={d.id} onChange={d.setId} options={DURATIONS} />
    </div>
  );
}

/** From / To pickers, shown only while Custom is chosen. */
export function CustomDates({ d }: { d: Duration }) {
  if (d.id !== "custom") return null;
  const { from, to } = d.custom;
  return (
    <div className={styles.dates}>
      <TextField label="From" type="date" value={from} max={to || undefined} onChange={(e) => d.setCustom((c) => ({ ...c, from: e.target.value }))} />
      <TextField label="To" type="date" value={to} min={from || undefined} onChange={(e) => d.setCustom((c) => ({ ...c, to: e.target.value }))} />
    </div>
  );
}
