import { redirect } from "next/navigation";
import { invoiceHref } from "@/lib/links";

/** Bills open in a popup on the list page, so an old /billing/<id> link forwards there. */
export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(invoiceHref(id));
}
