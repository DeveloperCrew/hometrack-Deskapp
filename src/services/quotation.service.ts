import { SEED_QUOTATIONS } from "@/data/seed";
import { addDays, todayIso } from "@/lib/invoice-calc";
import { foldQuotationGst } from "@/lib/legacy";
import { expireStale } from "@/lib/quotation";
import { readStorage, writeStorage } from "@/lib/storage";
import { settingsService } from "@/services/settings.service";
import type { Quotation, QuotationStatus } from "@/types/quotation";

const KEY = "quotations";

/** Loads everything, flipping sent quotations past their validity to Expired (and saving that). */
async function list(): Promise<Quotation[]> {
  const stored = readStorage<Quotation[]>(KEY);
  const folded = (stored ?? SEED_QUOTATIONS).map(foldQuotationGst);
  const { list: fresh, changed } = expireStale(folded.map((f) => f.value), todayIso());
  if (!stored || changed || folded.some((f) => f.changed)) writeStorage(KEY, fresh);
  return fresh;
}

const nextNumber = (all: Quotation[]) => Math.max(0, ...all.map((q) => q.number)) + 1;
const freshItems = (q: Quotation) => q.items.map((i) => ({ ...i, id: crypto.randomUUID() }));

/** Starting point for a copy or revision: dated today, valid for the number of days saved in Settings. */
function restart(src: Quotation) {
  const date = todayIso();
  return { date, validUntil: addDays(date, settingsService.get().defaults.quoteValidDays), status: "draft" as const, items: freshItems(src), supersededBy: undefined };
}

/**
 * Data access for quotations. Backed by localStorage for now;
 * replace the bodies with Firebase calls without touching consumers.
 */
export const quotationService = {
  list,

  async get(id: string): Promise<Quotation | null> {
    return (await list()).find((q) => q.id === id) ?? null;
  },

  async create(input: Omit<Quotation, "id" | "number">): Promise<Quotation> {
    const all = await list();
    const number = nextNumber(all);
    const created: Quotation = { ...input, id: `q-${number}`, number };
    writeStorage(KEY, [created, ...all]);
    return created;
  },

  /** Saves edits to one quotation. */
  async update(id: string, patch: Partial<Omit<Quotation, "id" | "number">>): Promise<Quotation> {
    const all = await list();
    const found = all.find((q) => q.id === id);
    if (!found) throw new Error("Quotation not found");
    const updated = { ...found, ...patch };
    writeStorage(KEY, all.map((q) => (q.id === id ? updated : q)));
    return updated;
  },

  async updateStatus(id: string, status: QuotationStatus): Promise<void> {
    await this.update(id, { status });
  },

  /** A new draft with its own number, same customer and items. */
  async duplicate(id: string): Promise<Quotation> {
    const all = await list();
    const src = all.find((q) => q.id === id);
    if (!src) throw new Error("Quotation not found");
    const number = nextNumber(all);
    const copy: Quotation = { ...src, ...restart(src), id: `q-${number}`, number, revision: undefined };
    writeStorage(KEY, [copy, ...all]);
    return copy;
  },

  /** A new draft version (R1, R2…) under the same number. The older version is kept and marked as replaced. */
  async revise(id: string): Promise<Quotation> {
    const all = await list();
    const src = all.find((q) => q.id === id);
    if (!src) throw new Error("Quotation not found");
    if (src.supersededBy) throw new Error("A newer revision already exists.");
    const revision = (src.revision ?? 0) + 1;
    const next: Quotation = { ...src, ...restart(src), id: `q-${src.number}-r${revision}`, revision };
    writeStorage(KEY, [next, ...all.map((q) => (q.id === id ? { ...q, supersededBy: next.id } : q))]);
    return next;
  },

  /** Every version of one quotation number, oldest first. */
  async versionsOf(q: Pick<Quotation, "number">): Promise<Quotation[]> {
    return (await list()).filter((x) => x.number === q.number).sort((a, b) => (a.revision ?? 0) - (b.revision ?? 0));
  },
};
