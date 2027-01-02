import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export type Theme = 'dark' | 'light';
export type ThemeMode = Theme | 'system';

const THEME_STORAGE_KEY = 'tds_theme';
const ACCENT_STORAGE_KEY = 'tds_accent';
const DEFAULT_ACCENT = '#588157';
const HEX_REGEX = /^#[0-9A-Fa-f]{6}$/;

interface ThemeContextValue {
  theme: Theme;
  themeMode: ThemeMode;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
  setThemeMode: (mode: ThemeMode) => void;
  accentColor: string;
  setAccentColor: (hex: string) => void;
  resetAccentColor: () => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getSystemTheme(): Theme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function readStoredThemeMode(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light' || saved === 'system') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

function readStoredAccent(): string {
  try {
    const saved = localStorage.getItem(ACCENT_STORAGE_KEY);
    if (saved && HEX_REGEX.test(saved)) return saved;
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_ACCENT;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(readStoredThemeMode);
  const [systemTheme, setSystemTheme] = useState<Theme>(getSystemTheme);
  const [accentColor, setAccentColorState] = useState<string>(readStoredAccent);

  const theme: Theme = themeMode === 'system' ? systemTheme : themeMode;
  const isDark = theme === 'dark';

  // Listen for OS theme changes when in "system" mode
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  // Apply theme class, native color-scheme, and mobile theme-color meta tag
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = theme;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? '#111613' : '#faf7f0');
    }

    try {
      localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      // Ignore storage errors
    }
  }, [theme, themeMode, isDark]);

  // Apply validated accent color CSS variable
  useEffect(() => {
    const validHex = HEX_REGEX.test(accentColor) ? accentColor : DEFAULT_ACCENT;
    document.documentElement.style.setProperty('--color-accent', validHex);

    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, validHex);
    } catch {
      // Ignore storage errors
    }
  }, [accentColor]);

  // Sync theme & accent changes across open browser tabs
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY && e.newValue) {
        if (e.newValue === 'dark' || e.newValue === 'light' || e.newValue === 'system') {
          setThemeModeState(e.newValue);
        }
      } else if (e.key === ACCENT_STORAGE_KEY && e.newValue && HEX_REGEX.test(e.newValue)) {
        setAccentColorState(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeModeState(next);
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeModeState((prev) => {
      const current = prev === 'system' ? getSystemTheme() : prev;
      return current === 'dark' ? 'light' : 'dark';
    });
  }, []);

  const setAccentColor = useCallback((hex: string) => {
    if (HEX_REGEX.test(hex)) {
      setAccentColorState(hex);
    }
  }, []);

  const resetAccentColor = useCallback(() => {
    setAccentColorState(DEFAULT_ACCENT);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      themeMode,
      isDark,
      toggleTheme,
      setTheme,
      setThemeMode,
      accentColor,
      setAccentColor,
      resetAccentColor,
    }),
    [theme, themeMode, isDark, toggleTheme, setTheme, setThemeMode, accentColor, setAccentColor, resetAccentColor]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}