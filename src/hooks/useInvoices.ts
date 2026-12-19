"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { invoiceService } from "@/services/invoice.service";
import type { Invoice } from "@/types/invoice";

export function useInvoices() {
  const [list, setList] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    invoiceService.list().then((data) => {
      setList(data);
      setLoading(false);
    });
  }, []);

  /** Swap in a bill that changed (a payment, a cancellation) so lists and totals follow. */
  const update = useCallback((next: Invoice) => setList((l) => l.map((i) => (i.id === next.id ? next : i))), []);

  const invoices = useMemo(() => [...list].sort((a, b) => b.number - a.number), [list]);
  return { invoices, loading, update };
}
