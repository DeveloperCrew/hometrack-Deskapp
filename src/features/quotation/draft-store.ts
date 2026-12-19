import { readStorage, removeStorage, writeStorage } from "@/lib/storage";
import type { QuotationDraft } from "./types";

const KEY = "quotation-draft";

export interface StoredDraft { draft: QuotationDraft; step: number; savedAt: string }

/** The one in-progress new quotation, kept so closing the tab never loses typing. */
export const draftStore = {
  load: () => readStorage<StoredDraft>(KEY),
  save: (draft: QuotationDraft, step: number) => writeStorage<StoredDraft>(KEY, { draft, step, savedAt: new Date().toISOString() }),
  clear: () => removeStorage(KEY),
};
