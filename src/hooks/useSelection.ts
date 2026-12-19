"use client";

import { useCallback, useMemo, useState } from "react";

/**
 * Row selection for a table. Only rows that are visible count as selected, so changing a tab or search
 * never leaves a bulk action pointing at rows the person cannot see.
 */
export function useSelection(visibleIds: string[]) {
  const [picked, setPicked] = useState<Set<string>>(() => new Set());
  const selected = useMemo(() => visibleIds.filter((id) => picked.has(id)), [visibleIds, picked]);
  const allOn = visibleIds.length > 0 && selected.length === visibleIds.length;

  const toggle = useCallback((id: string) => setPicked((s) => {
    const next = new Set(s);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  }), []);
  const toggleAll = useCallback(() => setPicked((s) => {
    const next = new Set(s);
    if (allOn) visibleIds.forEach((id) => next.delete(id)); else visibleIds.forEach((id) => next.add(id));
    return next;
  }), [allOn, visibleIds]);
  const clear = useCallback(() => setPicked(new Set()), []);

  return { selected, has: (id: string) => picked.has(id), toggle, toggleAll, clear, allOn, someOn: selected.length > 0 && !allOn };
}
