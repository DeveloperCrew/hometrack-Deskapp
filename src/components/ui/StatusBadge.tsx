import { CircleCheck, CircleX, Clock, Pencil, Send, type LucideIcon } from "lucide-react";
import type { QuotationStatus } from "@/types/quotation";
import styles from "./StatusBadge.module.css";

const LABEL: Record<QuotationStatus, string> = {
  draft: "Draft", sent: "Sent", accepted: "Accepted", rejected: "Rejected", expired: "Expired",
};
const ICON: Record<QuotationStatus, LucideIcon> = { draft: Pencil, sent: Send, accepted: CircleCheck, rejected: CircleX, expired: Clock };

export function StatusBadge({ status }: { status: QuotationStatus }) {
  const Icon = ICON[status];
  return <span className={`${styles.badge} ${styles[status]}`}><Icon size={13} aria-hidden />{LABEL[status]}</span>;
}
