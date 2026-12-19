const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

export const formatCurrency = (value: number) => inr.format(value);
export const formatCompact = (value: number) => compact.format(value);
export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
export const formatShort = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

const amount = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const formatAmount = (value: number) => amount.format(value);

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

const underThousand = (n: number): string => {
  const hundred = n >= 100 ? `${ONES[Math.floor(n / 100)]} Hundred` : "";
  const rest = n % 100;
  const tail = rest < 20 ? ONES[rest] : `${TENS[Math.floor(rest / 10)]}${rest % 10 ? ` ${ONES[rest % 10]}` : ""}`;
  return [hundred, tail].filter(Boolean).join(" ");
};

/** "Forty Nine Thousand Six Hundred Twenty Rupees Only", in the Indian crore / lakh system. */
export function amountInWords(amount: number): string {
  const rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);
  const parts = [
    [Math.floor(rupees / 10_000_000), "Crore"], [Math.floor(rupees / 100_000) % 100, "Lakh"],
    [Math.floor(rupees / 1000) % 100, "Thousand"], [rupees % 1000, ""],
  ] as const;
  const words = parts.filter(([n]) => n > 0).map(([n, unit]) => `${underThousand(n)}${unit ? ` ${unit}` : ""}`).join(" ");
  const paiseWords = paise > 0 ? ` and ${underThousand(paise)} Paise` : "";
  return `${words || "Zero"} Rupees${paiseWords} Only`;
}
