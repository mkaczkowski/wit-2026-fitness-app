import '@/global.css';

import { PortalHost } from '@rn-primitives/portal';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { queryClient } from '@/data/query-client';
import { NAV_THEME } from '@/lib/theme';

export default function RootLayout() {
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? NAV_THEME.dark : NAV_THEME.light;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={theme}>
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="detail" options={{ title: 'Detail' }} />
            <Stack.Screen name="session" options={{ title: 'Workout' }} />
            <Stack.Screen name="session-summary" options={{ title: 'Training Summary' }} />
            <Stack.Screen name="session-detail" options={{ title: 'Workout' }} />
            <Stack.Screen name="exercise-picker" options={{ title: 'Add exercises' }} />
            <Stack.Screen
              name="new-exercise"
              options={{ title: 'New Exercise', presentation: 'modal' }}
            />
            <Stack.Screen
              name="edit-exercise"
              options={{ title: 'Edit Exercise', presentation: 'modal' }}
            />
          </Stack>
          {/* Backs Dialog/DropdownMenu/Tooltip portals — mounted once at the root. */}
          <PortalHost />
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
