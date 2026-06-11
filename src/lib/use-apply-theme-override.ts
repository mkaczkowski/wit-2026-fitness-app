import { useEffect } from 'react';
import { Appearance } from 'react-native';

import type { ThemeMode } from '@/lib/units';

/**
 * Apply the persisted theme override (M5) to the running app. NativeWind
 * v5-preview.4 has no colorScheme API of its own; the override is React Native's
 * `Appearance.setColorScheme`, which is process-global and drives all three
 * appearance consumers at once: RN `useColorScheme()` (so the root nav
 * `ThemeProvider`'s `NAV_THEME` pick flips), NativeWind's
 * `@media(prefers-color-scheme)` token swap in `global.css`, and every screen.
 * `'system'` maps to `'unspecified'`, which restores following the OS appearance.
 */
export function useApplyThemeOverride(themeMode: ThemeMode): void {
  useEffect(() => {
    Appearance.setColorScheme(themeMode === 'system' ? 'unspecified' : themeMode);
  }, [themeMode]);
}
