import React, { createContext, useContext, useMemo, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';

export type ThemeMode = 'dark' | 'light';

type ThemeColors = {
  background: string;
  card: string;
  text: string;
  textSecondary: string;
  border: string;
  input: string;
  overlay: string;
  navbar: string;
  success: string;
  danger: string;
  muted: string;
};

const darkColors: ThemeColors = {
  background: '#000000',
  card: '#121212',
  text: '#ffffff',
  textSecondary: '#9ca3af',
  border: '#2a2a2a',
  input: '#1a1a1a',
  overlay: 'rgba(0,0,0,0.55)',
  navbar: '#000000',
  success: '#22c55e',
  danger: '#ef4444',
  muted: '#6b7280',
};

const lightColors: ThemeColors = {
  background: '#f4f4f5',
  card: '#ffffff',
  text: '#0a0a0a',
  textSecondary: '#52525b',
  border: '#e4e4e7',
  input: '#f4f4f5',
  overlay: 'rgba(0,0,0,0.4)',
  navbar: '#0a0a0a',
  success: '#16a34a',
  danger: '#dc2626',
  muted: '#71717a',
};

type ThemeContextValue = {
  theme: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>('dark');

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      isDark: theme === 'dark',
      colors: theme === 'dark' ? darkColors : lightColors,
      toggleTheme: () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark')),
      setTheme,
    }),
    [theme]
  );

  return (
    <ThemeContext.Provider value={value}>
      <View className="flex-1" style={{ backgroundColor: value.colors.background }}>
        <StatusBar style={value.isDark ? 'light' : 'dark'} />
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useAppTheme must be used within ThemeProvider');
  }
  return ctx;
}
