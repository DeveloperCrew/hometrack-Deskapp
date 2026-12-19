import { Suspense } from "react";
import { BillingList } from "@/features/billing";

export default function BillingPage() {
  return <Suspense><BillingList /></Suspense>;
}
