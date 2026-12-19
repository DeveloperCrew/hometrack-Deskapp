import { Suspense } from "react";
import { QuotationList } from "@/features/quotation";

export default function QuotationPage() {
  return <Suspense><QuotationList /></Suspense>;
}
