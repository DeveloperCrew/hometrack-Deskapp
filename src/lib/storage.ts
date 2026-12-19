const PREFIX = "hometrack:";

/** Provided by the desktop app's preload script (desktop/preload.js). Absent in a normal browser. */
type DesktopStore = {
  get(key: string): unknown;
  set(key: string, value: unknown): void;
  remove(key: string): void;
  clear(): void;
};

declare global {
  interface Window {
    hometrackDesktop?: DesktopStore;
  }
}

const desktop = (): DesktopStore | undefined => (typeof window === "undefined" ? undefined : window.hometrackDesktop);

export function readStorage<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const d = desktop();
    if (d) return (d.get(PREFIX + key) as T | null | undefined) ?? null;
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    const d = desktop();
    if (d) return d.set(PREFIX + key, value);
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: ignore for demo */
  }
}

export function removeStorage(key: string): void {
  if (typeof window === "undefined") return;
  try {
    const d = desktop();
    if (d) return d.remove(PREFIX + key);
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    /* blocked: ignore */
  }
}

/** Removes every key this app owns, in whichever store is in use. */
export function clearStorage(): void {
  if (typeof window === "undefined") return;
  try {
    const d = desktop();
    if (d) return d.clear();
    const ls = window.localStorage;
    const ours: string[] = [];
    for (let n = 0; n < ls.length; n++) {
      const k = ls.key(n);
      if (k?.startsWith(PREFIX)) ours.push(k);
    }
    for (const k of ours) ls.removeItem(k);
  } catch {
    /* blocked: ignore */
  }
}
