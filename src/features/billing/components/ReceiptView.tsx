"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Printer } from "lucide-react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { invoiceService } from "@/services/invoice.service";
import type { Invoice } from "@/types/invoice";
import { FitSheet } from "./FitSheet";
import { invoiceHref } from "@/lib/links";
import { ReceiptDocument } from "./ReceiptDocument";
import styles from "./ReceiptView.module.css";

export function ReceiptView() {
  const { id, paymentId } = useParams<{ id: string; paymentId: string }>();
  const [invoice, setInvoice] = useState<Invoice | null | undefined>(undefined);

  useEffect(() => {
    invoiceService.get(id).then(setInvoice);
  }, [id]);

  const payment = invoice?.payments.find((p) => p.id === paymentId);

  if (invoice === undefined) return <p className={styles.state}>Loading receipt…</p>;
  if (!invoice || !payment) {
    return (
      <div className={styles.state}>
        <p>We couldn’t find this receipt. The payment may have been removed.</p>
        <ButtonLink href={invoice ? invoiceHref(invoice.id) : "/billing"} variant="ghost">Back</ButtonLink>
      </div>
    );
  }

  return (
    <>
      <header className={styles.bar} data-print-hide>
        <ButtonLink href={invoiceHref(invoice.id)} variant="ghost"><ArrowLeft size={16} /> INV-{invoice.number}</ButtonLink>
        <h1 className={styles.title}>Receipt REC-{payment.receiptNo}</h1>
        <span className={styles.customer}>{invoice.customer}</span>
        <div className={styles.actions}>
          <Button onClick={() => window.print()}><Printer size={16} /> Print / Save as PDF</Button>
        </div>
      </header>
      <FitSheet><ReceiptDocument invoice={invoice} payment={payment} /></FitSheet>
    </>
  );
}
