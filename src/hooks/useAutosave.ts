"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Saves `value` shortly after it stops changing. Returns when it last saved.
 * `save` may return false to say it skipped (nothing worth saving yet).
 * Nothing is written until the value differs from what it was when autosave switched on,
 * and anything still pending is flushed when the page is left.
 */
export function useAutosave<T>(value: T, save: (v: T) => boolean | void | Promise<boolean | void>, enabled: boolean, delay = 700): Date | null {
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const baseline = useRef<T | null>(null);
  const pending = useRef<{ value: T } | null>(null);
  const saveRef = useRef(save);
  saveRef.current = save;

  const flush = useRef(async () => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    const done = await saveRef.current(p.value);
    if (done !== false) setSavedAt(new Date());
  });

  useEffect(() => {
    if (!enabled) { baseline.current = null; pending.current = null; return; }
    if (baseline.current === null) { baseline.current = value; return; }
    if (value === baseline.current) return;
    pending.current = { value };
    const t = setTimeout(() => void flush.current(), delay);
    return () => clearTimeout(t);
  }, [value, enabled, delay]);

  useEffect(() => {
    const run = flush.current;
    const leave = () => void run();
    window.addEventListener("pagehide", leave);
    return () => { window.removeEventListener("pagehide", leave); leave(); };
  }, []);

  return savedAt;
}
