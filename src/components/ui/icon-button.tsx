import { type SFSymbol } from 'expo-symbols';
import { Pressable } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

/**
 * Round, 44pt SF Symbol button (meets the iOS minimum touch target). The single
 * affordance for compact icon actions: the catalog "+" add, the session
 * stepper −/+, the header close. `variant` picks the surface; the icon tint
 * follows the surface so it reads in both modes.
 */
export function IconButton({
  name,
  onPress,
  accessibilityLabel,
  variant = 'muted',
  size = 20,
  disabled,
  className,
}: {
  name: SFSymbol;
  onPress?: () => void;
  accessibilityLabel: string;
  variant?: 'muted' | 'card' | 'primary';
  size?: number;
  disabled?: boolean;
  className?: string;
}) {
  const surface =
    variant === 'primary' ? 'bg-primary' : variant === 'card' ? 'bg-card' : 'bg-muted';
  const tint = variant === 'primary' ? 'primaryForeground' : 'foreground';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      className={cn(
        'h-11 w-11 items-center justify-center rounded-full active:opacity-70 disabled:opacity-40',
        surface,
        className,
      )}
    >
      <Icon name={name} size={size} color={tint} weight="semibold" />
    </Pressable>
  );
}
