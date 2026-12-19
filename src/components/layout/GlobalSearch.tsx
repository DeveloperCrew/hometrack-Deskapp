"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { FileText, ReceiptText, Search } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { InvoiceStatusBadge } from "@/features/billing/components/InvoiceStatusBadge";
import { formatCurrency, formatDate } from "@/lib/format";
import { invoiceStatus, todayIso } from "@/lib/invoice-calc";
import { invoiceHref, quotationHref } from "@/lib/links";
import { searchAll, type Hit } from "@/lib/search";
import { invoiceService } from "@/services/invoice.service";
import { quotationService } from "@/services/quotation.service";
import type { Invoice } from "@/types/invoice";
import type { Quotation } from "@/types/quotation";
import styles from "./GlobalSearch.module.css";

const hrefOf = (h: Hit) => (h.kind === "quotation" ? quotationHref(h.id) : invoiceHref(h.id));

/** Top bar search: finds quotations and bills by number, customer, phone, email or item, and opens the one you pick. */
export function GlobalSearch() {
  const router = useRouter();
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const root = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [data, setData] = useState<{ quotations: Quotation[]; invoices: Invoice[] }>({ quotations: [], invoices: [] });

  // Read the latest records each time the box is opened, so a document made a minute ago is found.
  const load = () => {
    Promise.all([quotationService.list(), invoiceService.list()]).then(([quotations, invoices]) => setData({ quotations, invoices }));
  };

  const result = useMemo(() => searchAll(query, data.quotations, data.invoices), [query, data]);
  const hits: Hit[] = useMemo(() => [...result.quotations, ...result.bills], [result]);
  const today = todayIso();

  const close = () => setOpen(false);
  const go = (h: Hit) => {
    router.push(hrefOf(h));
    setQuery("");
    close();
    input.current?.blur();
  };

  // Ctrl/Cmd + K jumps to the search box.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); input.current?.focus(); input.current?.select(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // A click anywhere else closes the results.
  useEffect(() => {
    const onDown = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") { if (query) setQuery(""); else input.current?.blur(); close(); return; }
    if (!hits.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => (a + 1) % hits.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setOpen(true); setActive((a) => (a - 1 + hits.length) % hits.length); }
    else if (e.key === "Enter") { e.preventDefault(); go(hits[Math.min(active, hits.length - 1)]); }
  };

  const row = (h: Hit, index: number) => (
    <li
      key={`${h.kind}-${h.id}`}
      id={`${listId}-${index}`}
      role="option"
      aria-selected={index === active}
      className={`${styles.option} ${index === active ? styles.on : ""}`}
      onMouseEnter={() => setActive(index)}
      onClick={() => go(h)}
    >
      <span className={styles.icon} aria-hidden>{h.kind === "quotation" ? <FileText size={16} /> : <ReceiptText size={16} />}</span>
      <span className={styles.text}>
        <strong>{h.title}</strong>
        <small>{formatDate(h.sub)} · {formatCurrency(h.amount)}</small>
      </span>
      {h.kind === "quotation" ? <StatusBadge status={h.quotation.status} /> : <InvoiceStatusBadge status={invoiceStatus(h.invoice, today)} />}
    </li>
  );

  const showPanel = open && query.trim().length > 0;

  return (
    <form ref={root} className={styles.search} onSubmit={(e) => e.preventDefault()} role="search">
      <Search size={16} aria-hidden />
      <input
        ref={input}
        type="search"
        placeholder="Search quotations, invoices, customers…"
        aria-label="Search quotations, invoices and customers"
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-activedescendant={showPanel && hits.length ? `${listId}-${Math.min(active, hits.length - 1)}` : undefined}
        autoComplete="off"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setActive(0); setOpen(true); }}
        onFocus={() => { load(); setOpen(true); }}
        onKeyDown={onKeyDown}
      />
      <kbd>Ctrl K</kbd>
      {showPanel && (
        <div className={styles.panel}>
          {hits.length === 0 ? (
            <p className={styles.empty}>Nothing found for “{query.trim()}”. Try a customer name, QT-453 or INV-12.</p>
          ) : (
            <ul id={listId} role="listbox" className={styles.list} aria-label="Search results">
              {result.quotations.length > 0 && <li role="presentation" className={styles.group}>Quotations</li>}
              {result.quotations.map((h, n) => row(h, n))}
              {result.bills.length > 0 && <li role="presentation" className={styles.group}>Bills</li>}
              {result.bills.map((h, n) => row(h, result.quotations.length + n))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}
