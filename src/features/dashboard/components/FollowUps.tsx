import { quotationHref } from "@/lib/links";
import { grandTotal } from "@/lib/calc";
import { quoteLabel } from "@/lib/quotation";
import { formatCurrency, formatShort } from "@/lib/format";
import type { Quotation } from "@/types/quotation";
import { ActivityList } from "./ActivityList";

export function FollowUps({ items }: { items: Quotation[] }) {
  return (
    <ActivityList
      title="Customer follow-ups"
      sub="Awaiting reply"
      empty="No quotations are waiting for a reply."
      rows={items.map((q) => ({
        id: q.id, href: quotationHref(q.id), name: q.customer,
        meta: `${quoteLabel(q)}, sent ${formatShort(q.date)}`, amount: formatCurrency(grandTotal(q)),
      }))}
    />
  );
}
