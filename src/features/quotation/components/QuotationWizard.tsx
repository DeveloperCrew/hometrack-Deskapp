"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Save } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Stepper } from "@/components/ui/Stepper";
import { useToast } from "@/components/ui/Toast";
import { useAutosave } from "@/hooks/useAutosave";
import { quoteLabel } from "@/lib/quotation";
import { quotationHref } from "@/lib/links";
import { quotationService } from "@/services/quotation.service";
import { settingsService } from "@/services/settings.service";
import type { Quotation } from "@/types/quotation";
import { draftStore } from "../draft-store";
import type { QuotationDraft } from "../types";
import { draftToPatch, draftToQuotation, emptyDraft, isStepValid, knownCustomers, knownItems, quotationToDraft, stepHint, STEPS } from "../utils";
import { QuotationModal } from "./QuotationModal";
import { StepCustomer } from "./StepCustomer";
import { StepItems } from "./StepItems";
import { StepReview } from "./StepReview";
import { StepTerms } from "./StepTerms";
import { SummaryCard } from "./SummaryCard";
import styles from "./QuotationWizard.module.css";

const hasContent = (d: QuotationDraft) => !!d.customer.trim() || d.items.some((i) => i.name.trim());
const clock = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

/** New quotation, or (with quotationId) editing a saved draft. Both save as you type. */
export function QuotationWizard({ quotationId }: { quotationId?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [past, setPast] = useState<Quotation[]>([]);
  const [draft, setDraft] = useState<QuotationDraft>(emptyDraft);
  const [existing, setExisting] = useState<Quotation | null>(null);
  const [load, setLoad] = useState<"loading" | "ready" | "missing" | "locked">("loading");
  const [restoredAt, setRestoredAt] = useState<Date | null>(null);
  const editing = !!quotationId;

  /** Today's date, validity and wording from Settings. */
  const fresh = (): QuotationDraft => {
    const s = settingsService.get();
    return { ...emptyDraft(), validDays: s.defaults.quoteValidDays, terms: s.defaults.terms, subject: s.firstPage.subject };
  };

  useEffect(() => {
    quotationService.list().then(setPast);
    if (quotationId) {
      quotationService.get(quotationId).then((q) => {
        if (!q) return setLoad("missing");
        if (q.status !== "draft" || q.supersededBy) return setLoad("locked");
        setExisting(q);
        setDraft(quotationToDraft(q));
        setLoad("ready");
      });
      return;
    }
    const saved = draftStore.load();
    if (saved && hasContent(saved.draft)) {
      setDraft(saved.draft);
      setStep(saved.step);
      setRestoredAt(new Date(saved.savedAt));
    } else {
      setDraft(fresh());
    }
    setLoad("ready");
  }, [quotationId]);

  const ready = load === "ready";
  // Edits to a saved draft go straight into it; a new quotation waits in a draft slot until saved.
  const savedAt = useAutosave(draft, (d) => {
    if (!hasContent(d)) return false;
    if (existing) {
      if (!d.customer.trim()) return false;
      return void quotationService.update(existing.id, draftToPatch(d));
    }
    draftStore.save(d, step);
  }, ready && !saving);

  const onChange = (patch: Partial<QuotationDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const startFresh = () => {
    draftStore.clear();
    setDraft(fresh());
    setStep(0);
    setRestoredAt(null);
  };
  const last = step === STEPS.length - 1;
  const valid = isStepValid(step, draft);
  const hint = stepHint(step, draft);
  const nextNumber = Math.max(0, ...past.map((q) => q.number)) + 1;
  const label = existing ? quoteLabel(existing) : `QT-${nextNumber}`;
  const known = knownCustomers(past);
  const canOpen = (i: number) => Array.from({ length: i }, (_, s) => s).every((s) => isStepValid(s, draft));

  const save = async () => {
    setSaving(true);
    try {
      if (existing) {
        await quotationService.update(existing.id, draftToPatch(draft));
        toast(`${label} was updated.`, "success", { title: "Quotation updated" });
        router.push(quotationHref(existing.id));
      } else {
        const { id: _id, number: _number, ...input } = draftToQuotation(draft);
        const created = await quotationService.create(input);
        draftStore.clear();
        toast(`QT-${created.number} for ${created.customer} is saved as a draft. Mark it as sent once you share it.`, "success", { title: "Quotation created" });
        router.push(quotationHref(created.id));
      }
    } catch {
      toast("Could not save the quotation. Please try again.", "error");
      setSaving(false);
    }
  };

  if (load === "loading") return <p className={styles.state}>Loading…</p>;
  if (load !== "ready") {
    return (
      <div className={styles.state}>
        <p>{load === "missing" ? "We couldn’t find this quotation." : "Only drafts can be edited, so the copy the customer received never changes. Use Revise to make a new version instead."}</p>
        <ButtonLink href={quotationId && load === "locked" ? quotationHref(quotationId) : "/quotation"} variant="ghost">Back</ButtonLink>
      </div>
    );
  }

  return (
    <>
      <header className={styles.top}>
        <div>
          <h1 className={styles.title}>{editing ? "Edit quotation" : "New quotation"} <span className={styles.number}>{label}</span></h1>
          <p className={styles.saved} role="status">{savedAt ? `Draft saved at ${clock(savedAt)}` : "Your work is saved automatically"}</p>
        </div>
        <Stepper steps={STEPS} current={step} onSelect={setStep} canSelect={canOpen} />
        <ButtonLink href={existing ? quotationHref(existing.id) : "/quotation"} variant="ghost">{editing ? "Close" : "Cancel"}</ButtonLink>
      </header>
      {restoredAt && (
        <p className={styles.restored} role="status">
          We restored your unsaved quotation from {restoredAt.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}.
          <button type="button" onClick={startFresh}>Start a new one instead</button>
        </p>
      )}
      <div className={styles.layout}>
        <section className={styles.card}>
          <div className={styles.body}>
            {step === 0 && <StepCustomer draft={draft} onChange={onChange} known={known} />}
            {step === 1 && <StepItems draft={draft} onChange={onChange} suggestions={knownItems(past)} />}
            {step === 2 && <StepTerms draft={draft} onChange={onChange} />}
            {step === 3 && <StepReview draft={draft} onEdit={setStep} />}
          </div>
          <footer className={styles.footer}>
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}><ArrowLeft size={16} /> Back</Button>
            <div className={styles.next}>
              {!valid && <span className={styles.hint} role="status">{hint}</span>}
              {last ? (
                <Button onClick={save} disabled={saving}><Save size={16} /> {saving ? "Saving…" : existing ? "Save changes" : "Save quotation"}</Button>
              ) : (
                <Button onClick={() => setStep(step + 1)} disabled={!valid}>Continue <ArrowRight size={16} /></Button>
              )}
            </div>
          </footer>
        </section>
        <SummaryCard quotation={draftToQuotation(draft)} onPreview={draft.customer.trim() ? () => setPreviewing(true) : undefined} />
      </div>
      {previewing && <QuotationModal quotation={draftToQuotation(draft, existing?.number ?? nextNumber)} onClose={() => setPreviewing(false)} preview />}
    </>
  );
}
