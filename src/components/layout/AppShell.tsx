import type { ReactNode } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import styles from "./AppShell.module.css";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
    <div className={styles.shell} data-app-shell>
      <Sidebar />
      <main className={styles.main} data-app-main>
        <Topbar />
        <div className={styles.content} data-app-content>{children}</div>
      </main>
    </div>
    </ToastProvider>
  );
}
