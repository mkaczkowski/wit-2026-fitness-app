import { View, type ViewProps } from 'react-native';

import { SHADOW } from '@/lib/theme';
import { cn } from '@/lib/utils';

/**
 * Elevated grouped-surface container (UI Guidelines "Shadows & elevation"): a
 * `bg-card` panel with the iOS radius (16) and a soft shadow in light mode. The
 * elevation comes from `SHADOW` applied as `style` (not className) so it is
 * reliable regardless of NativeWind's boxShadow handling; in dark mode the
 * lighter `card` surface on the black base carries the depth and the shadow is
 * near-invisible by design.
 *
 * Reach for this before hand-rolling a bordered/padded `View` for a metric card,
 * a form group surface, or any raised panel.
 */
export function Card({
  children,
  elevation = 'card',
  className,
  style,
  ...props
}: ViewProps & {
  children: React.ReactNode;
  elevation?: 'sm' | 'card' | 'raised' | 'none';
  className?: string;
}) {
  return (
    <View
      className={cn('rounded-lg bg-card', className)}
      style={[elevation === 'none' ? null : SHADOW[elevation], style]}
      {...props}
    >
      {children}
    </View>
  );
}
