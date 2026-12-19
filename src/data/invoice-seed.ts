import { invoiceTotal } from "@/lib/invoice-calc";
import type { Invoice, PaymentMode } from "@/types/invoice";

type Pay = [date: string, share: number | "rest", mode: PaymentMode, note?: string];

function make(
  number: number, customer: string, quotationNumber: number, date: string, dueDate: string,
  items: Invoice["items"], pays: Pay[],
): Invoice {
  const total = invoiceTotal({ items, discount: 0 });
  let received = 0;
  const payments = pays.map(([payDate, share, mode, note], n) => {
    const amount = share === "rest" ? Math.round((total - received) * 100) / 100 : Math.round(total * share);
    received += amount;
    return { id: `${number}-p${n + 1}`, date: payDate, amount, mode, note };
  });
  return {
    id: `inv-${number}`, number, customer, quotationId: `q-${quotationNumber}`, quotationNumber,
    date, dueDate, discount: 0, items, payments,
  };
}

const lump = (number: number, amount: number): Invoice["items"] => [
  { id: `${number}-1`, name: "Supply and installation", unitPrice: amount, qty: 1 },
];

export const SEED_INVOICES: Invoice[] = [
  make(106, "Keerthi Nagar Residency", 453, "2026-12-18", "2026-12-25", [
    { id: "106-1", name: "2 MP IP Camera", unitPrice: 3800, qty: 5 },
    { id: "106-2", name: "8 Channel NVR", unitPrice: 7700, qty: 1 },
    { id: "106-3", name: "1 TB Hard Disk", unitPrice: 7800, qty: 1 },
    { id: "106-4", name: "8 Channel PoE Switch", unitPrice: 5400, qty: 1 },
    { id: "106-5", name: "RJ Connectors", unitPrice: 50, qty: 10 },
    { id: "106-6", name: "Network Rack", unitPrice: 1300, qty: 1 },
    { id: "106-7", name: "Cable charge (per metre)", unitPrice: 90, qty: 88, unit: "MTR" },
  ], []),
  make(105, "Navaratna Hotel", 452, "2026-12-14", "2026-12-28", lump(105, 182000), [
    ["2026-12-14", 0.5, "bank", "Advance"],
    ["2026-12-18", 0.3, "upi", "On delivery"],
  ]),
  make(104, "Gokulam Galleria", 451, "2026-12-09", "2026-12-16", lump(104, 96500), [
    ["2026-12-09", 0.5, "cash", "Advance"],
  ]),
  make(103, "Muthoot Finance, Kaloor", 448, "2026-11-22", "2026-12-06", lump(103, 128400), [
    ["2026-11-22", 0.5, "bank", "Advance"],
    ["2026-12-04", "rest", "bank", "Final settlement"],
  ]),
  make(102, "BMH Clinic", 446, "2026-11-02", "2026-11-16", lump(102, 88600), [
    ["2026-11-02", 0.5, "upi", "Advance"],
    ["2026-11-14", "rest", "cash"],
  ]),
  make(101, "Federal Bank ATM", 445, "2026-10-21", "2026-11-04", lump(101, 67500), [
    ["2026-10-30", "rest", "cheque", "Cheque received"],
  ]),
];
