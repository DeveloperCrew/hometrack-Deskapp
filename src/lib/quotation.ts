import type { Quotation } from "@/types/quotation";

/** "453", or "453-R1" for a revision. */
export const quoteNo = (q: Pick<Quotation, "number" | "revision">) => `${q.number}${q.revision ? `-R${q.revision}` : ""}`;
export const quoteLabel = (q: Pick<Quotation, "number" | "revision">) => `QT-${quoteNo(q)}`;

/** The newest version of a quotation. Older versions are kept but left out of lists and totals. */
export const isCurrent = (q: Pick<Quotation, "supersededBy">) => !q.supersededBy;

/** Sent quotations whose validity has passed become Expired. Drafts and decided ones are left alone. */
export function expireStale(list: Quotation[], today: string): { list: Quotation[]; changed: boolean } {
  let changed = false;
  const next = list.map((q) => {
    if (q.status === "sent" && q.validUntil < today) {
      changed = true;
      return { ...q, status: "expired" as const };
    }
    return q;
  });
  return { list: next, changed };
}
