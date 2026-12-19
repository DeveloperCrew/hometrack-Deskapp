import { invoiceHref } from "@/lib/links";
import { InvoiceStatusBadge } from "@/features/billing/components/InvoiceStatusBadge";
import { formatCurrency, formatShort } from "@/lib/format";
import { invoiceStatus, invoiceTotal } from "@/lib/invoice-calc";
import type { Invoice } from "@/types/invoice";
import { ActivityList } from "./ActivityList";

export function RecentBills({ items, today }: { items: Invoice[]; today: string }) {
  return (
    <ActivityList
      title="Recent bills"
      sub="Latest invoices"
      empty="No bills raised yet."
      rows={items.map((i) => ({
        id: i.id, href: invoiceHref(i.id), name: i.customer, meta: `INV-${i.number}, ${formatShort(i.date)}`,
        amount: formatCurrency(invoiceTotal(i)), badge: <InvoiceStatusBadge status={invoiceStatus(i, today)} />,
      }))}
    />
  );
}
