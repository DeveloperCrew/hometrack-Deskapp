import { Ban, CircleAlert, CircleCheck, CircleDot, Clock, type LucideIcon } from "lucide-react";
import type { InvoiceStatus } from "@/types/invoice";
import styles from "./InvoiceStatusBadge.module.css";

export const INVOICE_STATUS_LABEL: Record<InvoiceStatus, string> = {
  unpaid: "Unpaid", partial: "Partly paid", paid: "Paid", overdue: "Overdue", cancelled: "Cancelled",
};
const ICON: Record<InvoiceStatus, LucideIcon> = { unpaid: Clock, partial: CircleDot, paid: CircleCheck, overdue: CircleAlert, cancelled: Ban };

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const Icon = ICON[status];
  return <span className={`${styles.badge} ${styles[status]}`}><Icon size={13} aria-hidden />{INVOICE_STATUS_LABEL[status]}</span>;
}
