"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import styles from "./Toast.module.css";

type Tone = "success" | "error" | "info";

export interface ToastOptions {
  /** Bold first line. When set, the message becomes the smaller line under it. */
  title?: string;
  /** How long it stays, in milliseconds. Hovering pauses it. */
  duration?: number;
  action?: { label: string; onClick: () => void };
}

interface ToastItem { id: number; message: string; tone: Tone; title?: string; life: number; action?: ToastOptions["action"] }

type Notify = (message: string, tone?: Tone, options?: ToastOptions) => void;
const ToastContext = createContext<Notify>(() => {});

/** Call `const toast = useToast(); toast("Saved")` from any client component. Add `{ title }` for a two-line toast. */
export const useToast = () => useContext(ToastContext);

const ICON = { success: CircleCheck, error: CircleAlert, info: Info };

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const next = useRef(0);

  const dismiss = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const push = useCallback<Notify>((message, tone = "success", options = {}) => {
    const id = ++next.current;
    const life = options.duration ?? (tone === "error" ? 7000 : options.title ? 5500 : 4000);
    setItems((l) => [...l.slice(-2), { id, message, tone, title: options.title, life, action: options.action }]);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className={styles.stack} role="status" aria-live="polite" data-print-hide>
        {items.map((t) => {
          const Icon = ICON[t.tone];
          return (
            <div key={t.id} className={`${styles.toast} ${styles[t.tone]}`} role={t.tone === "error" ? "alert" : undefined}>
              <span className={styles.icon}><Icon size={19} strokeWidth={2.1} /></span>
              <div className={styles.body}>
                <p className={styles.title}>{t.title ?? t.message}</p>
                {t.title && <p className={styles.desc}>{t.message}</p>}
                {t.action && <button type="button" className={styles.act} onClick={() => { t.action?.onClick(); dismiss(t.id); }}>{t.action.label}</button>}
              </div>
              <button type="button" className={styles.close} aria-label="Dismiss" onClick={() => dismiss(t.id)}><X size={15} /></button>
              {/* Counts the time down. The toast leaves when it runs out, and hovering pauses it. */}
              <span className={styles.timer} style={{ animationDuration: `${t.life}ms` }} onAnimationEnd={() => dismiss(t.id)} aria-hidden />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
