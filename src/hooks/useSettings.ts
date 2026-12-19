"use client";

import { useEffect, useState } from "react";
import { DEFAULT_SETTINGS, settingsService } from "@/services/settings.service";
import type { AppSettings } from "@/types/settings";

/** Current settings. Starts with defaults (matches the server render), then loads saved values. */
export function useSettings(): AppSettings {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    const load = () => setSettings(settingsService.get());
    load();
    window.addEventListener("hometrack:settings", load);
    return () => window.removeEventListener("hometrack:settings", load);
  }, []);

  return settings;
}
