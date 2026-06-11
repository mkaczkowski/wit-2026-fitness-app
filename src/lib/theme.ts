import { DarkTheme, DefaultTheme } from 'expo-router';
import { Platform, type ViewStyle } from 'react-native';

type NavTheme = typeof DefaultTheme;

/**
 * Runtime mirror of the CSS tokens in global.css, for APIs that take color
 * values as props instead of className (NativeTabs, navigation ThemeProvider,
 * the TextInput caret/placeholder). Keep these in sync with global.css by hand —
 * there is no shared source on native.
 */
export const THEME = {
  light: {
    background: '#f2f2f7',
    foreground: '#1c1c1e',
    card: '#ffffff',
    cardForeground: '#1c1c1e',
    primary: '#ee6934',
    primaryForeground: '#ffffff',
    secondary: '#f6b026',
    muted: '#e5e5ea',
    mutedForeground: '#8e8e93',
    border: '#c6c6c8',
    destructive: '#ff3b30',
  },
  dark: {
    background: '#000000',
    foreground: '#ffffff',
    card: '#1c1c1e',
    cardForeground: '#ffffff',
    primary: '#ee6934',
    primaryForeground: '#ffffff',
    secondary: '#f6b026',
    muted: '#2c2c2e',
    mutedForeground: '#98989f',
    border: '#38383a',
    destructive: '#ff453a',
  },
} as const;

/**
 * iOS elevation presets (UI Guidelines "Shadows & elevation"). Applied as RN
 * `style` (not className) by the `Card` primitive so elevation is reliable
 * regardless of NativeWind's boxShadow translation. Light mode uses soft
 * shadows; dark mode leans on the lighter `popover` surface for depth, so the
 * shadow there is near-invisible by design (kept faint, not removed).
 */
export const SHADOW: Record<'sm' | 'card' | 'raised', ViewStyle> = Platform.select({
  ios: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 2,
    },
    card: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
    },
    raised: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 24,
    },
  },
  default: { sm: {}, card: {}, raised: {} },
}) as Record<'sm' | 'card' | 'raised', ViewStyle>;

// Navigation themes: spread the framework defaults (carries `fonts`) and swap colors.
export const NAV_THEME: { light: NavTheme; dark: NavTheme } = {
  light: {
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      primary: THEME.light.primary,
      background: THEME.light.background,
      card: THEME.light.card,
      text: THEME.light.foreground,
      border: THEME.light.border,
      notification: THEME.light.destructive,
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      ...DarkTheme.colors,
      primary: THEME.dark.primary,
      background: THEME.dark.background,
      card: THEME.dark.card,
      text: THEME.dark.foreground,
      border: THEME.dark.border,
      notification: THEME.dark.destructive,
    },
  },
};
