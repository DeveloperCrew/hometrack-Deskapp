import { invoiceHref } from "@/lib/links";
import { dueNote } from "@/features/billing/utils";
import { formatCurrency } from "@/lib/format";
import { balanceDue, invoiceStatus } from "@/lib/invoice-calc";
import type { Invoice } from "@/types/invoice";
import { ActivityList } from "./ActivityList";

/** Bills with money still to collect. The hook already puts the most urgent first. */
export function PaymentFollowUps({ items, today }: { items: Invoice[]; today: string }) {
  return (
    <ActivityList
      title="Payment follow-ups"
      sub="Money to collect"
      empty="Nothing to collect. Every bill is settled."
      rows={items.map((i) => {
        const note = dueNote(i, invoiceStatus(i, today), today);
        return { id: i.id, href: invoiceHref(i.id), name: i.customer, meta: `INV-${i.number}, ${note.text.toLowerCase()}`, late: note.late, amount: formatCurrency(balanceDue(i)) };
      })}
    />
  );
}
