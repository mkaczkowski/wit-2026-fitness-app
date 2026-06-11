import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { cn } from '@/lib/utils';

/**
 * Root shell for a screen: a safe-area container painted with the app
 * background. Centralises the `flex-1` workaround (it no-ops on `SafeAreaView`
 * in NativeWind v5-preview.4, so the inline style is mandatory, see Stack
 * Deviations) that was copy-pasted, comment and all, into every screen.
 *
 * `edges` is forwarded to `SafeAreaView` (e.g. `['bottom']` for a modal sheet
 * whose top inset the navigator already handles); `className` extends the
 * background (merged via `cn`).
 */
export function Screen({
  children,
  edges,
  className,
}: {
  children: React.ReactNode;
  edges?: readonly Edge[];
  className?: string;
}) {
  return (
    <SafeAreaView style={{ flex: 1 }} edges={edges} className={cn('bg-background', className)}>
      {children}
    </SafeAreaView>
  );
}
