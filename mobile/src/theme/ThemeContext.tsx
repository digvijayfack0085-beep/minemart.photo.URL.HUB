import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface AppThemeColors {
  background: string;
  surface: string;
  surfaceSecondary: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentText: string;
  primaryButton: string;
  primaryButtonText: string;
  danger: string;
  dangerBg: string;
  dangerBorder: string;
  success: string;
  successBg: string;
  successBorder: string;
  warning: string;
  warningBg: string;
  warningBorder: string;
  overlay: string;
}

const LIGHT_COLORS: AppThemeColors = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceSecondary: '#F1F5F9',
  border: '#E2E8F0',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  accent: '#2563EB',
  accentText: '#FFFFFF',
  primaryButton: '#0F172A',
  primaryButtonText: '#FFFFFF',
  danger: '#DC2626',
  dangerBg: '#FEF2F2',
  dangerBorder: '#FECACA',
  success: '#059669',
  successBg: '#ECFDF5',
  successBorder: '#A7F3D0',
  warning: '#D97706',
  warningBg: '#FFFBEB',
  warningBorder: '#FDE68A',
  overlay: 'rgba(15, 23, 42, 0.55)',
};

const DARK_COLORS: AppThemeColors = {
  background: '#090D16',
  surface: '#111827',
  surfaceSecondary: '#1E293B',
  border: '#1F2937',
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  accent: '#3B82F6',
  accentText: '#FFFFFF',
  primaryButton: '#F8FAFC',
  primaryButtonText: '#0F172A',
  danger: '#F87171',
  dangerBg: '#2A1215',
  dangerBorder: '#7F1D1D',
  success: '#34D399',
  successBg: '#0B291E',
  successBorder: '#065F46',
  warning: '#FBBF24',
  warningBg: '#2A1F0A',
  warningBorder: '#78350F',
  overlay: 'rgba(0, 0, 0, 0.72)',
};

const STORAGE_KEY = 'minemart_theme_preference';

interface ThemeContextValue {
  preference: ThemePreference;
  isDark: boolean;
  colors: AppThemeColors;
  setPreference: (pref: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          setPreferenceState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setPreference = (pref: ThemePreference) => {
    setPreferenceState(pref);
    AsyncStorage.setItem(STORAGE_KEY, pref).catch(() => {});
  };

  const isDark =
    preference === 'dark' || (preference === 'system' && systemScheme === 'dark');

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      isDark,
      colors: isDark ? DARK_COLORS : LIGHT_COLORS,
      setPreference,
    }),
    [preference, isDark]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
