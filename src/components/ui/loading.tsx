import { ActivityIndicator, View, useColorScheme } from 'react-native';

import { THEME } from '@/lib/theme';

/**
 * Centered loading state, branded with the primary tint. Replaces the plain
 * "Loading…" text that was repeated inline across the catalog, history, detail,
 * session, picker, and summary screens, so every in-flight read reads the same.
 */
export function Loading() {
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? THEME.dark : THEME.light;
  return (
    <View className="flex-1 items-center justify-center px-6">
      <ActivityIndicator color={theme.primary} />
    </View>
  );
}
