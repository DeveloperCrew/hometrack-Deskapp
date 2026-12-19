"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";

/** Reads ?open=<id>&pay=1 so a link can open a popup on the list page. Call `clear` once the popup is open. */
export function useOpenFromUrl() {
  const params = useSearchParams();
  const clear = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("open");
    url.searchParams.delete("pay");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }, []);
  return { id: params.get("open"), pay: params.get("pay") === "1", clear };
}
