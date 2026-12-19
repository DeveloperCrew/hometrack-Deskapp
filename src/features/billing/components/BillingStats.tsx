import { balanceDue, invoiceTotal } from "@/lib/invoice-calc";
import { formatCurrency } from "@/lib/format";
import { inSpan, type Span } from "@/lib/duration";
import type { Metric } from "@/components/ui/MetricsCard";
import type { Invoice } from "@/types/invoice";

const sum = (list: number[]) => list.reduce((s, n) => s + n, 0);
const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/**
 * Figures for the top of the Billing page, for the chosen duration: invoices dated inside it,
 * and payments received inside it. Cancelled bills are on record but are not money owed, received or raised.
 */
export function billingMetrics(all: Invoice[], today: string, span: Span): Metric[] {
  const live = all.filter((i) => !i.cancelledAt);
  const raised = live.filter((i) => inSpan(span, i.date));
  const received = live.flatMap((i) => i.payments).filter((p) => inSpan(span, p.date));

  const open = raised.filter((i) => balanceDue(i) > 0);
  const toCollect = sum(open.map(balanceDue));
  const overdueList = open.filter((i) => i.dueDate < today);
  const overdue = sum(overdueList.map(balanceDue));

  return [
    { label: "To collect", value: formatCurrency(toCollect), note: open.length === 0 ? "Every invoice is settled" : `Across ${plural(open.length, "open invoice")}` },
    { label: "Overdue", value: formatCurrency(overdue), note: overdue > 0 ? `${plural(overdueList.length, "invoice")} past due date` : "Nothing is overdue", late: overdue > 0 },
    { label: "Received", value: formatCurrency(sum(received.map((p) => p.amount))), note: `${plural(received.length, "payment")} recorded` },
    { label: "Invoiced", value: formatCurrency(sum(raised.map(invoiceTotal))), note: `${plural(raised.length, "invoice")} raised` },
  ];
}
