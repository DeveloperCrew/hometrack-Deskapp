import { MetricsCard } from "@/components/ui/MetricsCard";
import { formatCompact } from "@/lib/format";

interface Props {
  month: string;
  quotedThisMonth: number;
  quotedCount: number;
  awaitingValue: number;
  awaitingCount: number;
  drafts: number;
  conversion: number;
  revenue: number;
  revenueMonth: number;
  paymentCount: number;
  pending: number;
  overdue: number;
  openCount: number;
}

export function StatCards(s: Props) {
  const items = [
    { label: "Total revenue", value: `₹${formatCompact(s.revenue)}`, note: `₹${formatCompact(s.revenueMonth)} this month, ${s.paymentCount} ${s.paymentCount === 1 ? "payment" : "payments"}` },
    { label: "Pending payments", value: `₹${formatCompact(s.pending)}`, note: s.overdue > 0 ? `₹${formatCompact(s.overdue)} overdue, ${s.openCount} open ${s.openCount === 1 ? "bill" : "bills"}` : `${s.openCount} open ${s.openCount === 1 ? "bill" : "bills"}, none overdue`, late: s.overdue > 0 },
    { label: `Quoted in ${s.month}`, value: `₹${formatCompact(s.quotedThisMonth)}`, note: `${s.quotedCount} quotations, ${s.drafts} ${s.drafts === 1 ? "draft" : "drafts"} to finish` },
    { label: "Waiting for reply", value: `₹${formatCompact(s.awaitingValue)}`, note: `${s.awaitingCount} sent to customers` },
    { label: "Win rate", value: `${s.conversion}%`, note: "accepted vs. decided" },
  ];
  return <MetricsCard metrics={items} />;
}
