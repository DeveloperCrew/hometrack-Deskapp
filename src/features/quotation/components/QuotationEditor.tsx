"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Check, CircleAlert, CircleCheck, Eye, FileX, Lock, Package, Save, ScrollText, UserRound, type LucideIcon } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { useAutosave } from "@/hooks/useAutosave";
import { quoteLabel } from "@/lib/quotation";
import { quotationHref } from "@/lib/links";
import { quotationService } from "@/services/quotation.service";
import type { Quotation } from "@/types/quotation";
import type { QuotationDraft } from "../types";
import { draftToPatch, draftToQuotation, isStepValid, knownCustomers, knownItems, quotationToDraft, stepHint } from "../utils";
import { QuotationModal } from "./QuotationModal";
import { StepCustomer } from "./StepCustomer";
import { StepItems } from "./StepItems";
import { StepTerms } from "./StepTerms";
import { SummaryCard } from "./SummaryCard";
import styles from "./QuotationEditor.module.css";

const clock = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

interface SectionProps {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  /** true = complete, false = needs attention, undefined = optional section. */
  done?: boolean;
  children: ReactNode;
}

/** One block of the form: icon, title, a line of help and a small completeness mark. */
function Section({ id, icon: Icon, title, description, done, children }: SectionProps) {
  return (
    <section id={id} className={styles.section} aria-labelledby={`${id}-title`}>
      <header className={styles.sectionHead}>
        <span className={styles.icon} aria-hidden><Icon size={18} /></span>
        <div className={styles.sectionText}>
          <h2 id={`${id}-title`} className={styles.sectionTitle}>{title}</h2>
          <p className={styles.sectionLead}>{description}</p>
        </div>
        {done !== undefined && (
          <span className={`${styles.mark} ${done ? styles.markOk : styles.markWarn}`}>
            {done ? <Check size={13} aria-hidden /> : <CircleAlert size={13} aria-hidden />}
            {done ? "Complete" : "Needs attention"}
          </span>
        )}
      </header>
      <div className={styles.sectionBody}>{children}</div>
    </section>
  );
}

function Skeleton() {
  return (
    <div className={styles.skeleton} aria-busy="true" aria-label="Loading quotation">
      <div className={styles.skHead} />
      <div className={styles.skLayout}>
        <div className={styles.skMain}><div /><div /><div /></div>
        <div className={styles.skSide} />
      </div>
    </div>
  );
}

function Notice({ title, text, href, action }: { title: string; text: string; href: string; action: string }) {
  return (
    <div className={styles.notice}>
      <span className={styles.noticeIcon} aria-hidden><FileX size={22} /></span>
      <h1>{title}</h1>
      <p>{text}</p>
      <ButtonLink href={href} variant="ghost"><ArrowLeft size={16} /> {action}</ButtonLink>
    </div>
  );
}

/**
 * Edit a saved draft on one page. Every section is visible at once (no steps to click through),
 * changes save as you type, and Save changes closes the editor and returns to the list.
 */
export function QuotationEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [existing, setExisting] = useState<Quotation | null>(null);
  const [past, setPast] = useState<Quotation[]>([]);
  const [draft, setDraft] = useState<QuotationDraft | null>(null);
  const [load, setLoad] = useState<"loading" | "ready" | "missing" | "locked">("loading");
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  useEffect(() => {
    quotationService.list().then(setPast);
    quotationService.get(id).then((q) => {
      if (!q) return setLoad("missing");
      if (q.status !== "draft" || q.supersededBy) return setLoad("locked");
      setExisting(q);
      setDraft(quotationToDraft(q));
      setLoad("ready");
    });
  }, [id]);

  const ready = load === "ready" && !!existing && !!draft;

  // Edits go straight into the saved draft. A nameless customer is never written over a good one.
  const savedAt = useAutosave(draft, (d) => {
    if (!d || !existing || !d.customer.trim()) return false;
    return void quotationService.update(existing.id, draftToPatch(d));
  }, ready && !saving);

  const onChange = useCallback((patch: Partial<QuotationDraft>) => setDraft((d) => (d ? { ...d, ...patch } : d)), []);

  const customerOk = draft ? isStepValid(0, draft) : false;
  const itemsOk = draft ? isStepValid(1, draft) : false;
  const canSave = customerOk && itemsOk;
  const problem = !draft ? "" : !customerOk ? stepHint(0, draft) : stepHint(1, draft);
  const jump = (sectionId: string) => document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });

  const save = useCallback(async () => {
    if (!existing || !draft || !canSave || saving) return;
    setSaving(true);
    try {
      await quotationService.update(existing.id, draftToPatch(draft));
      toast(`${quoteLabel(existing)} was updated.`, "success", { title: "Quotation updated" });
      router.push(quotationHref(existing.id));
    } catch {
      toast("Could not save the quotation. Please try again.", "error");
      setSaving(false);
    }
  }, [existing, draft, canSave, saving, toast, router]);

  // Cmd/Ctrl + S saves, as people expect from any editor.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  if (load === "loading") return <Skeleton />;
  if (load === "missing") return <Notice title="Quotation not found" text="It may have been deleted, or cleared from this browser’s storage." href="/quotation" action="Back to quotations" />;
  if (load === "locked") return <Notice title="This quotation can’t be edited" text="Only drafts can be edited, so the copy your customer received never changes. Use Revise to start a new version instead." href="/quotation" action="Back to quotations" />;
  if (!existing || !draft) return null;

  const label = quoteLabel(existing);
  const preview: Quotation = { ...draftToQuotation(draft, existing.number), revision: existing.revision };
  const canPreview = draft.customer.trim().length > 0;

  return (
    <>
      <nav className={styles.crumbs} aria-label="Breadcrumb" data-print-hide>
        <Link href="/quotation"><ArrowLeft size={14} aria-hidden /> Quotations</Link>
        <span aria-hidden>/</span>
        <span>{label}</span>
        <span aria-hidden>/</span>
        <span aria-current="page">Edit</span>
      </nav>

      <header className={styles.top}>
        <div className={styles.topText}>
          <h1 className={styles.title}>Edit quotation <span className={styles.number}>{label}</span></h1>
          <p className={styles.sub}>{draft.customer.trim() || "Untitled customer"} · changes save automatically as you type.</p>
        </div>
        <div className={styles.topSide}>
          <StatusBadge status={existing.status} />
        </div>
      </header>

      <div className={styles.layout}>
        <div className={styles.main}>
          <Section id="customer" icon={UserRound} title="Customer" description="Who the quotation is addressed to. Only the name is required." done={customerOk}>
            <StepCustomer bare draft={draft} onChange={onChange} known={knownCustomers(past).filter((q) => q.id !== existing.id)} />
          </Section>

          <Section id="items" icon={Package} title="Items and pricing" description="Each material or service with its unit price and quantity. Names you used before are suggested." done={itemsOk}>
            <StepItems bare draft={draft} onChange={onChange} suggestions={knownItems(past)} />
          </Section>

          <Section id="terms" icon={ScrollText} title="Terms and conditions" description="One term per line. Each line prints as a bullet on the quotation.">
            <StepTerms bare draft={draft} onChange={onChange} />
          </Section>

          <div className={styles.dock} data-print-hide>
            <p className={`${styles.state} ${!canSave ? styles.stateWarn : ""}`} role="status" aria-live="polite">
              {canSave ? (
                <><CircleCheck size={15} aria-hidden /> {savedAt ? `All changes saved at ${clock(savedAt)}` : "Changes save automatically"}</>
              ) : (
                <><CircleAlert size={15} aria-hidden /> <button type="button" onClick={() => jump(customerOk ? "items" : "customer")}>{problem}</button></>
              )}
            </p>
            <div className={styles.dockActions}>
              <Button variant="ghost" onClick={() => setPreviewing(true)} disabled={!canPreview}><Eye size={16} /> Preview</Button>
              <Button onClick={save} disabled={!canSave || saving}><Save size={16} /> {saving ? "Saving…" : "Save changes"}</Button>
            </div>
          </div>
        </div>

        <aside className={styles.side}>
          <SummaryCard quotation={draftToQuotation(draft)} />
          <ul className={styles.facts} aria-label="Quotation details">
            <li><span>Valid for</span><strong>{draft.validDays} {draft.validDays === 1 ? "day" : "days"}</strong></li>
            <li><span>Terms</span><strong>{draft.terms.split("\n").filter((t) => t.trim()).length} lines</strong></li>
          </ul>
          <p className={styles.private}><Lock size={12} aria-hidden /> Buying prices and profit stay private. They are never printed.</p>
        </aside>
      </div>

      {previewing && <QuotationModal quotation={preview} onClose={() => setPreviewing(false)} preview />}
    </>
  );
}
