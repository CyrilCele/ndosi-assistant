"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Appearance = "light" | "dark" | "system";
export type Accent = "violet" | "blue" | "emerald" | "rose" | "amber";

type ThemeContextValue = {
  appearance: Appearance;
  accent: Accent;
  setAppearance: (value: Appearance) => void;
  setAccent: (value: Accent) => void;
};

const STORAGE_KEY = "ndosi-theme-preferences";

const ThemeContext = createContext<ThemeContextValue | null>(null);

const accents: Accent[] = ["violet", "blue", "emerald", "rose", "amber"];

function applyTheme(appearance: Appearance, accent: Accent) {
  const root = document.documentElement;
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = appearance === "system"
    ? (systemDark ? "dark" : "light")
    : appearance;

  root.dataset.theme = resolved;
  root.dataset.accent = accent;
  root.style.colorScheme = resolved;
}

function readPreferences(): {
  appearance: Appearance;
  accent: Accent;
} {
  const defaults = { appearance: "system" as Appearance, accent: "violet" as Accent };

  if (typeof window === "undefined") return defaults;

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return defaults;

    const preferences = JSON.parse(saved) as {
      appearance?: string;
      accent?: string;
    };

    return {
      appearance: ["light", "dark", "system"].includes(preferences.appearance ?? "")
        ? preferences.appearance as Appearance
        : defaults.appearance,
      accent: accents.includes(preferences.accent as Accent)
        ? preferences.accent as Accent
        : defaults.accent,
    };
  } catch {
    return defaults;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(readPreferences);
  const [appearance, setAppearanceState] = useState<Appearance>(initial.appearance);
  const [accent, setAccentState] = useState<Accent>(initial.accent);

  useEffect(() => {
    applyTheme(appearance, accent);

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ appearance, accent }),
      );
    } catch {
      // Appearance still works if browser storage is unavailable.
    }
  }, [appearance, accent]);

  useEffect(() => {
    if (appearance !== "system") return;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => applyTheme("system", accent);

    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [appearance, accent]);

  const setAppearance = useCallback((value: Appearance) => {
    setAppearanceState(value);
  }, []);

  const setAccent = useCallback((value: Accent) => {
    setAccentState(value);
  }, []);

  const value = useMemo(
    () => ({ appearance, accent, setAppearance, setAccent }),
    [appearance, accent, setAppearance, setAccent],
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return context;
}
