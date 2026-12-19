/**
 * Quotations and bills open in a popup on their list page, so every link to one points at the list
 * with ?open=<id>. The list reads it, opens the popup and clears the address.
 */
export const quotationHref = (id: string) => `/quotation?open=${encodeURIComponent(id)}`;
export const invoiceHref = (id: string, opts?: { pay?: boolean }) => `/billing?open=${encodeURIComponent(id)}${opts?.pay ? "&pay=1" : ""}`;
