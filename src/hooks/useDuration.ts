"use client";

import { useMemo, useState } from "react";
import { monthStartIso, resolveDuration, spanCaption, todayIso, type CustomSpan, type DurationId } from "@/lib/duration";

/** State behind the Weekly / Monthly / Yearly / Custom filter. */
export function useDuration() {
  const today = todayIso();
  const [id, setId] = useState<DurationId>("all");
  const [custom, setCustom] = useState<CustomSpan>(() => ({ from: monthStartIso(todayIso()), to: todayIso() }));
  const span = useMemo(() => resolveDuration(id, today, custom), [id, today, custom]);
  return { id, setId, custom, setCustom, span, caption: spanCaption(id, span) };
}
export type Duration = ReturnType<typeof useDuration>;
