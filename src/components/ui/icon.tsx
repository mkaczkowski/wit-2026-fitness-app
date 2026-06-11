import { SymbolView, type SFSymbol } from 'expo-symbols';
import { useColorScheme } from 'react-native';

import { THEME } from '@/lib/theme';

/** Semantic color slots an icon can take, resolved from the live theme mirror. */
type IconColor =
  | 'foreground'
  | 'mutedForeground'
  | 'primary'
  | 'primaryForeground'
  | 'secondary'
  | 'destructive';

/**
 * SF Symbol wrapper (iOS-only, via `expo-symbols`). The single seam for the
 * app's iconography so size/weight/tint stay consistent and tints read from the
 * semantic theme tokens (auto-flipping in dark mode) rather than raw colors.
 * Replaces the text-glyph affordances (`›` `+` `×` `✓` `−`) with real symbols.
 */
export function Icon({
  name,
  size = 20,
  color = 'foreground',
  weight = 'medium',
}: {
  name: SFSymbol;
  size?: number;
  color?: IconColor;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
}) {
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? THEME.dark : THEME.light;
  return <SymbolView name={name} size={size} tintColor={theme[color]} weight={weight} />;
}
