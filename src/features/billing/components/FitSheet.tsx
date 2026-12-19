"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./ReceiptView.module.css";

const SHEET_PX = 794; // 210mm at 96dpi

/** Scales the A4 sheet down to the space it has, so nothing scrolls sideways. */
export function FitSheet({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setZoom(Math.min(1, el.clientWidth / SHEET_PX));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return <div ref={box} className={styles.fit}><div style={{ zoom }}>{children}</div></div>;
}
