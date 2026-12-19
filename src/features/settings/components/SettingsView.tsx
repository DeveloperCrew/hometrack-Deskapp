"use client";

import { PageHeading } from "@/components/layout/PageHeading";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Building2, Database, FileText, ImageIcon, LayoutTemplate, Receipt, UserRound, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { DEFAULT_SETTINGS, settingsService } from "@/services/settings.service";
import type { AppSettings } from "@/types/settings";
import type { SectionProps, TabId } from "../types";
import { AdminSection } from "./sections/AdminSection";
import { BrandSection } from "./sections/BrandSection";
import { BusinessSection } from "./sections/BusinessSection";
import { DataSection } from "./sections/DataSection";
import { BillingSection } from "./sections/BillingSection";
import { QuotationSection } from "./sections/QuotationSection";
import { FirstPageSection } from "./sections/FirstPageSection";
import styles from "./SettingsView.module.css";

type Tab = { id: TabId; label: string; desc: string; icon: LucideIcon };
/** Grouped so the list reads as three jobs, not six equal items. Order here is also the arrow-key order. */
const GROUPS: { label: string; tabs: Tab[] }[] = [
  { label: "Account", tabs: [
    { id: "admin", label: "Admin profile", desc: "Who you are in this app. Your name, role and photo show in the top bar.", icon: UserRound },
  ] },
  { label: "Company", tabs: [
    { id: "business", label: "Business", desc: "Your name, contact details and signatory. They appear on every quotation and invoice.", icon: Building2 },
    { id: "brand", label: "Brand images", desc: "The logo, signature and client logos used on your documents.", icon: ImageIcon },
  ] },
  { label: "Documents", tabs: [
    { id: "quotation", label: "Quotation", desc: "Defaults, terms and PDF layout for new quotations.", icon: FileText },
    { id: "first-page", label: "Quotation first page", desc: "The cover letter customers read before the price list.", icon: LayoutTemplate },
    { id: "billing", label: "Billing", desc: "Due days, bank details, terms and PDF layout for invoices.", icon: Receipt },
  ] },
  { label: "Backup", tabs: [
    { id: "data", label: "Your data", desc: "Download a backup of everything here, or restore one.", icon: Database },
  ] },
];
const TABS: Tab[] = GROUPS.flatMap((g) => g.tabs);

const IMAGE_KEYS = ["logo", "clientsImage", "signature"] as const;

/** Which tabs hold edits that are not saved yet. */
function changedTabs(a: AppSettings, b: AppSettings): Set<TabId> {
  const same = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);
  const images = (s: AppSettings) => IMAGE_KEYS.map((k) => s.firstPage[k]);
  const page = (s: AppSettings) => Object.fromEntries(Object.entries(s.firstPage).filter(([k]) => !(IMAGE_KEYS as readonly string[]).includes(k)));
  const out = new Set<TabId>();
  if (!same(a.admin, b.admin)) out.add("admin");
  if (!same(a.business, b.business)) out.add("business");
  if (!same(images(a), images(b))) out.add("brand");
  if (!same(page(a), page(b))) out.add("first-page");
  const quote = (s: AppSettings) => [s.defaults.quoteValidDays, s.defaults.terms, s.pdf.quotation, s.termTemplates.filter((t) => t.kind === "quotation")];
  const bill = (s: AppSettings) => [s.defaults.invoiceDueDays, s.defaults.invoiceTerms, s.bank, s.pdf.billing, s.termTemplates.filter((t) => t.kind === "invoice")];
  if (!same(quote(a), quote(b))) out.add("quotation");
  if (!same(bill(a), bill(b))) out.add("billing");
  return out;
}

export function SettingsView() {
  const toast = useToast();
  const [saved, setSaved] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [draft, setDraft] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<TabId>("business");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const s = settingsService.get();
    setSaved(s);
    setDraft(s);
    setLoaded(true);
    // Opens the tab named in the address (/settings#admin), on load and when only the # part changes.
    const fromHash = () => {
      const id = window.location.hash.slice(1) as TabId;
      if (TABS.some((t) => t.id === id)) setTab(id);
      else if ((id as string) === "defaults") setTab("quotation"); // old bookmark
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  const select = (id: TabId) => {
    setTab(id);
    window.history.replaceState(null, "", `#${id}`);
  };

  const dirtyTabs = useMemo(() => (loaded ? changedTabs(saved, draft) : new Set<TabId>()), [loaded, saved, draft]);
  const dirty = dirtyTabs.size > 0;

  const setAdmin: SectionProps["setAdmin"] = (p) => setDraft((s) => ({ ...s, admin: { ...s.admin, ...p } }));
  const setBusiness: SectionProps["setBusiness"] = (p) => setDraft((s) => ({ ...s, business: { ...s.business, ...p } }));
  const setFirstPage: SectionProps["setFirstPage"] = (p) => setDraft((s) => ({ ...s, firstPage: { ...s.firstPage, ...p } }));
  const setDefaults: SectionProps["setDefaults"] = (p) => setDraft((s) => ({ ...s, defaults: { ...s.defaults, ...p } }));

  const setBank: SectionProps["setBank"] = (p) => setDraft((s) => ({ ...s, bank: { ...s.bank, ...p } }));
  const setPdf: SectionProps["setPdf"] = (doc, p) => setDraft((s) => ({ ...s, pdf: { ...s.pdf, [doc]: { ...s.pdf[doc], ...p } } }));
  const setTemplates: SectionProps["setTemplates"] = (termTemplates) => setDraft((s) => ({ ...s, termTemplates }));

  // Name and phone are printed on every document, so they cannot be blank.
  const problem = !draft.business.name.trim() ? "Business name is required" : !draft.business.phone.trim() ? "Phone is required" : "";

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = () => {
    const { admin, business: b, defaults: d, firstPage: f, bank, pdf, termTemplates } = draft;
    const lines = (t: string) => t.split("\n").map((x) => x.trim()).filter(Boolean).join("\n");
    const clean: AppSettings = {
      admin: { ...admin, name: admin.name.trim(), role: admin.role.trim(), email: admin.email.trim(), phone: admin.phone.trim() },
      business: Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.trim()])) as AppSettings["business"],
      firstPage: { ...f, subject: f.subject.trim(), salutation: f.salutation.trim(), clientsTitle: f.clientsTitle.trim(), body: f.body.trim(), closing: f.closing.trim() },
      defaults: { ...d, terms: lines(d.terms), invoiceTerms: lines(d.invoiceTerms) },
      bank: Object.fromEntries(Object.entries(bank).map(([k, v]) => [k, k === "other" ? lines(v) : v.trim()])) as AppSettings["bank"],
      pdf: {
        quotation: { ...pdf.quotation, thanksLine: pdf.quotation.thanksLine.trim(), footerNote: pdf.quotation.footerNote.trim() },
        billing: { ...pdf.billing, thanksLine: pdf.billing.thanksLine.trim(), footerNote: pdf.billing.footerNote.trim() },
      },
      // A set needs a name and at least one term; blank rows are dropped.
      termTemplates: termTemplates.map((t) => ({ ...t, name: t.name.trim(), lines: lines(t.lines) })).filter((t) => t.name && t.lines),
    };
    settingsService.save(clean);
    setSaved(clean);
    setDraft(clean);
    toast("Settings saved. New documents will use them.");
  };

  const reload = () => {
    const s = settingsService.get();
    setSaved(s);
    setDraft(s);
  };

  // Arrow keys move between tabs, like a native tab list.
  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const step = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = TABS[(index + step + TABS.length) % TABS.length];
    select(next.id);
    tabRefs.current[next.id]?.focus();
  };

  const section: SectionProps = { draft, setAdmin, setBusiness, setFirstPage, setDefaults, setBank, setPdf, setTemplates };
  const current = TABS.find((t) => t.id === tab)!;

  return (
    <>
      <PageHeading title="Settings" description="Company details, document defaults and backups." />

      <div className={styles.shell}>
        <aside className={styles.navCol}>
          <nav className={styles.tabs} aria-label="Settings sections">
            <div role="tablist" aria-orientation="vertical" className={styles.tablist}>
              {GROUPS.map((group) => (
                <div key={group.label} role="presentation" className={styles.group}>
                  {group.tabs.map(({ id, label }) => (
                    <button
                      key={id}
                      ref={(el) => { tabRefs.current[id] = el; }}
                      type="button"
                      role="tab"
                      id={`tab-${id}`}
                      aria-selected={tab === id}
                      aria-controls="settings-panel"
                      tabIndex={tab === id ? 0 : -1}
                      className={`${styles.tab} ${tab === id ? styles.on : ""}`}
                      onClick={() => select(id)}
                      onKeyDown={(e) => onKeyDown(e, TABS.findIndex((t) => t.id === id))}
                    >
                      {label}
                      {dirtyTabs.has(id) && <i className={styles.dot} title="Unsaved changes" aria-label="Unsaved changes" />}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </nav>
        </aside>

        <div className={styles.content}>
          <div id="settings-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className={styles.panel}>
            <header className={styles.panelHead}>
              <h2 className={styles.panelTitle}>{current.label}</h2>
              <p className={styles.panelDesc}>{current.desc}</p>
            </header>
            {tab === "admin" && <AdminSection {...section} />}
            {tab === "business" && <BusinessSection {...section} />}
            {tab === "brand" && <BrandSection {...section} />}
            {tab === "first-page" && <FirstPageSection {...section} />}
            {tab === "quotation" && <QuotationSection {...section} />}
            {tab === "billing" && <BillingSection {...section} />}
            {tab === "data" && <DataSection onRestored={reload} />}
          </div>

          {dirty && (
            <div className={styles.savebar} role="region" aria-label="Unsaved changes" data-print-hide>
              <span className={styles.savebarText}>
                <i aria-hidden />
                {problem ? (
                  <>{problem}. <button type="button" className={styles.fix} onClick={() => select("business")}>Fix in Business</button></>
                ) : (
                  <>Unsaved changes in {[...dirtyTabs].map((t) => TABS.find((x) => x.id === t)!.label).join(", ")}</>
                )}
              </span>
              <Button variant="ghost" onClick={() => setDraft(saved)}>Discard</Button>
              <Button onClick={save} disabled={!!problem}>Save changes</Button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
