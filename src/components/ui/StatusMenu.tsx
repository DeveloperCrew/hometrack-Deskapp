"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import type { QuotationStatus } from "@/types/quotation";
import { StatusBadge } from "./StatusBadge";
import styles from "./StatusMenu.module.css";

export const STATUS_OPTIONS: { id: QuotationStatus; label: string; hint: string }[] = [
  { id: "draft", label: "Draft", hint: "Still being prepared" },
  { id: "sent", label: "Sent", hint: "Shared with the customer" },
  { id: "accepted", label: "Accepted", hint: "Customer confirmed the order" },
  { id: "rejected", label: "Rejected", hint: "Customer declined" },
  { id: "expired", label: "Expired", hint: "Validity period is over" },
];

export const statusLabel = (s: QuotationStatus) => STATUS_OPTIONS.find((o) => o.id === s)?.label ?? s;

/** Status is set by hand: the admin picks where the quotation stands. */
export function StatusMenu({ status, onChange, label = "Change status" }: { status: QuotationStatus; onChange: (next: QuotationStatus) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);

  // The menu is fixed to the screen so a table's scroll area never clips it.
  // It opens below the badge, or above it when there is no room.
  useLayoutEffect(() => {
    if (!open || !trigger.current || !menu.current) return;
    const t = trigger.current.getBoundingClientRect();
    const h = menu.current.offsetHeight;
    const w = menu.current.offsetWidth;
    const below = t.bottom + 6 + h <= window.innerHeight - 8;
    setPos({
      top: below ? t.bottom + 6 : Math.max(8, t.top - 6 - h),
      left: Math.min(Math.max(8, t.left), window.innerWidth - w - 8),
    });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); setOpen(false); }
    };
    document.addEventListener("mousedown", away);
    const close = () => setOpen(false);
    document.addEventListener("keydown", esc, true);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  return (
    <div className={styles.root} ref={root}>
      <button ref={trigger} type="button" className={styles.trigger} aria-haspopup="listbox" aria-expanded={open} aria-label={label} onClick={() => { setPos(null); setOpen(!open); }}>
        <StatusBadge status={status} /><ChevronDown size={15} />
      </button>
      {open && (
        <ul ref={menu} className={styles.menu} role="listbox" aria-label="Quotation status" style={pos ? { top: pos.top, left: pos.left } : { visibility: "hidden" }}>
          {STATUS_OPTIONS.map((o) => (
            <li key={o.id} role="option" aria-selected={o.id === status}>
              <button type="button" onClick={() => { setOpen(false); if (o.id !== status) onChange(o.id); }}>
                <span><strong>{o.label}</strong><small>{o.hint}</small></span>
                {o.id === status && <Check size={16} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
