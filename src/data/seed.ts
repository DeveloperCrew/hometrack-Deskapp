import type { Quotation, QuotationStatus } from "@/types/quotation";

const addDays = (iso: string, days: number) => {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const simple = (number: number, customer: string, date: string, status: QuotationStatus, amount: number): Quotation => ({
  id: `q-${number}`,
  number,
  customer,
  date,
  validUntil: addDays(date, 30),
  status,
  items: [{ id: `${number}-1`, name: "Supply and installation", unitPrice: amount, qty: 1 }],
});

export const SEED_QUOTATIONS: Quotation[] = [
  {
    id: "q-453",
    number: 453,
    customer: "Keerthi Nagar Residency",
    date: "2026-12-16",
    validUntil: "2027-01-15",
    status: "sent",
    items: [
      { id: "453-1", name: "2 MP IP Camera", unitPrice: 3800, qty: 5 },
      { id: "453-2", name: "8 Channel NVR", unitPrice: 7700, qty: 1 },
      { id: "453-3", name: "1 TB Hard Disk", unitPrice: 7800, qty: 1 },
      { id: "453-4", name: "8 Channel PoE Switch", unitPrice: 5400, qty: 1 },
      { id: "453-5", name: "RJ Connectors", unitPrice: 50, qty: 10 },
      { id: "453-6", name: "Network Rack", unitPrice: 1300, qty: 1 },
      { id: "453-7", name: "Cable charge (per metre)", unitPrice: 90, qty: 88 },
    ],
  },
  simple(452, "Navaratna Hotel", "2026-12-12", "accepted", 182000),
  simple(451, "Gokulam Galleria", "2026-12-08", "accepted", 96500),
  simple(450, "EduAcharya Institute", "2026-12-03", "draft", 74200),
  simple(449, "Gautham Hospital", "2026-11-27", "sent", 238000),
  simple(448, "Muthoot Finance, Kaloor", "2026-11-19", "accepted", 128400),
  simple(447, "Forum Mall Kiosk", "2026-11-11", "rejected", 54000),
  simple(446, "BMH Clinic", "2026-10-29", "accepted", 88600),
  simple(445, "Federal Bank ATM", "2026-10-18", "accepted", 67500),
  simple(444, "Triumph Showroom", "2026-10-05", "expired", 142000),
  simple(443, "Max Fashion Store", "2026-09-22", "accepted", 119800),
  simple(442, "Starbucks Outlet", "2026-09-10", "accepted", 101300),
  simple(441, "Harley-Davidson Kochi", "2026-08-21", "accepted", 156000),
  simple(440, "Flipkart Hub", "2026-08-06", "rejected", 210000),
  simple(439, "Indian Railways Depot", "2026-07-24", "accepted", 175000),
  simple(438, "Samsung Service Centre", "2026-07-09", "accepted", 83000),
];
