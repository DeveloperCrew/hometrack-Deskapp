import { redirect } from "next/navigation";
import { quotationHref } from "@/lib/links";

/** Quotations open in a popup on the list page, so an old /quotation/<id> link forwards there. */
export default async function QuotationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(quotationHref(id));
}
