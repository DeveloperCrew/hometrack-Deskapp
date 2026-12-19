"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Copy, GitBranch, Pencil, Receipt } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { quoteLabel } from "@/lib/quotation";
import { invoiceHref } from "@/lib/links";
import { invoiceService } from "@/services/invoice.service";
import { quotationService } from "@/services/quotation.service";
import type { Invoice } from "@/types/invoice";
import type { Quotation } from "@/types/quotation";

/**
 * What can be done with a quotation, by where it stands:
 * drafts are edited in place, sent ones are revised (the customer's copy never changes),
 * accepted ones become one bill, and any can be duplicated.
 */
export function QuotationActions({ quotation: q }: { quotation: Quotation }) {
  const router = useRouter();
  const toast = useToast();
  const [bill, setBill] = useState<Invoice | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    invoiceService.findByQuotation(q.id).then(setBill);
  }, [q.id]);

  const run = async (make: () => Promise<Quotation>, message: (n: Quotation) => string) => {
    setBusy(true);
    try {
      const created = await make();
      toast(message(created));
      router.push(`/quotation/${created.id}/edit`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Something went wrong. Please try again.", "error");
      setBusy(false);
    }
  };

  const current = !q.supersededBy;
  // A quotation that already has a bill is final: its price is what was billed.
  const canRevise = current && bill === null && ["sent", "rejected", "expired"].includes(q.status);

  return (
    <>
      {q.status === "draft" && current && <ButtonLink href={`/quotation/${q.id}/edit`} variant="ghost"><Pencil size={16} /> Edit</ButtonLink>}
      {canRevise && (
        <Button variant="ghost" disabled={busy} onClick={() => run(() => quotationService.revise(q.id), (n) => `${quoteLabel(n)} created. The earlier version is kept.`)}><GitBranch size={16} /> Revise</Button>
      )}
      <Button variant="ghost" disabled={busy} onClick={() => run(() => quotationService.duplicate(q.id), (n) => `Copied as ${quoteLabel(n)}.`)}><Copy size={16} /> Duplicate</Button>
      {q.status === "accepted" && bill !== undefined && (
        bill
          ? <ButtonLink href={invoiceHref(bill.id)} variant="ghost"><Receipt size={16} /> View bill INV-{bill.number}</ButtonLink>
          : <ButtonLink href={`/billing/new?quotation=${q.id}`}><Receipt size={16} /> Create bill</ButtonLink>
      )}
    </>
  );
}
