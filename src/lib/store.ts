import { create } from "zustand";
import { getSettings, saveSettings, type AppSettings } from "./db";

interface UIState {
  role: "teacher" | "hos" | null;
  theme: "light" | "dark";
  fontScale: number;
  installDismissed: boolean;
  hydrated: boolean;
  currentFileId: string | null;
  setRole: (r: "teacher" | "hos" | null) => void;
  setTheme: (t: "light" | "dark") => void;
  setFontScale: (s: number) => void;
  setCurrentFileId: (id: string | null) => void;
  dismissInstall: () => void;
  resetInstallDismissed: () => void;
  hydrate: () => Promise<void>;
}

function systemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(t: "light" | "dark") {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", t === "dark");
}

export const useUI = create<UIState>((set, get) => ({
  role: null,
  theme: "light",
  fontScale: 1,
  installDismissed: false,
  hydrated: false,
  currentFileId: null,
  setRole: (r) => {
    set({ role: r });
    void saveSettings({ ...currentSettings(get()), role: r ?? undefined });
  },
  setTheme: (t) => {
    applyTheme(t);
    set({ theme: t });
    void saveSettings({ ...currentSettings(get()), theme: t });
  },
  setFontScale: (s) => {
    set({ fontScale: s });
    void saveSettings({ ...currentSettings(get()), fontScale: s });
  },
  setCurrentFileId: (id) => {
    set({ currentFileId: id });
    void saveSettings({ ...currentSettings(get()), currentFileId: id ?? undefined });
  },
  dismissInstall: () => {
    set({ installDismissed: true });
    void saveSettings({ ...currentSettings(get()), installDismissed: true });
  },
  resetInstallDismissed: () => {
    set({ installDismissed: false });
    void saveSettings({ ...currentSettings(get()), installDismissed: false });
  },
  hydrate: async () => {
    if (get().hydrated) return;
    try {
      const s = await getSettings();
      const theme = s.theme === "dark" || s.theme === "light" ? s.theme : systemTheme();
      applyTheme(theme);
      set({
        role: s.role ?? null,
        theme,
        fontScale: s.fontScale ?? 1,
        installDismissed: !!s.installDismissed,
        currentFileId: s.currentFileId ?? null,
        hydrated: true,
      });
    } catch {
      set({ hydrated: true });
    }
  },
}));

function currentSettings(state: UIState): AppSettings {
  return {
    key: "settings",
    role: state.role ?? undefined,
    theme: state.theme,
    fontScale: state.fontScale,
    currentFileId: state.currentFileId ?? undefined,
    installDismissed: state.installDismissed,
  };
}
