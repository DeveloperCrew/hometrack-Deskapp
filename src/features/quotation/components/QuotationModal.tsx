"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Printer, X } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { quoteLabel } from "@/lib/quotation";
import type { Quotation } from "@/types/quotation";
import { QuotationDocument } from "./QuotationDocument";
import styles from "./QuotationModal.module.css";

const SHEET_PX = 794; // 210mm at 96dpi

interface Props {
  quotation: Quotation;
  onClose: () => void;
  /** Marks the popup as a preview of an unsaved quotation. */
  preview?: boolean;
  /** Extra buttons for the header, such as edit and duplicate. */
  actions?: ReactNode;
  /** Replaces the plain status badge, for a menu that changes the status. */
  status?: ReactNode;
  /** Every version of this quotation. Shown as a switcher when there is more than one. */
  versions?: Quotation[];
  onSelectVersion?: (id: string) => void;
}

export function QuotationModal({ quotation: q, onClose, preview, actions, status, versions = [], onSelectVersion }: Props) {
  const [zoom, setZoom] = useState(1);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closeFn = useRef(onClose);
  closeFn.current = onClose;

  useEffect(() => {
    const fit = () => setZoom(Math.min(1, (window.innerWidth - 48) / SHEET_PX));
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeFn.current();
    fit();
    closeRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("resize", fit);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("resize", fit);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return createPortal(
    <div className={styles.root} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.panel} role="dialog" aria-modal="true" aria-label={`Quotation ${q.number}${q.revision ? ` revision ${q.revision}` : ""}`}>
        <header className={styles.bar} data-print-hide>
          <h2 className={styles.title}>{preview ? "Preview" : quoteLabel(q)}<span>{q.customer}</span></h2>
          {!preview && (status ?? <StatusBadge status={q.status} />)}
          <div className={styles.actions}>
            {actions}
            <Button onClick={() => window.print()}><Printer size={16} /> Print / Save as PDF</Button>
            <button ref={closeRef} type="button" className={styles.close} aria-label="Close" onClick={onClose}><X size={18} /></button>
          </div>
        </header>
        {!preview && (versions.length > 1 || q.supersededBy) && (
          <nav className={styles.versions} aria-label="Versions" data-print-hide>
            <span>Versions</span>
            {versions.map((v) => (
              <button key={v.id} type="button" aria-current={v.id === q.id ? "true" : undefined} className={v.id === q.id ? styles.on : undefined} onClick={() => onSelectVersion?.(v.id)}>
                {v.revision ? `R${v.revision}` : "Original"}
              </button>
            ))}
            {q.supersededBy && <em>This version was replaced by a newer one.</em>}
          </nav>
        )}
        <div className={styles.scroll}>
          <div style={{ zoom }} data-doc-zoom><QuotationDocument quotation={q} /></div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
