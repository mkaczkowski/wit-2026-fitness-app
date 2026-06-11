import { Pressable } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

/**
 * A text action in a native Stack header (Cancel / Save / Create / Edit). The
 * single source of truth for header-button sizing and tint so they read the same
 * on every screen: 18pt, brand-tinted for the affirmative `primary` action and
 * neutral `foreground` for a cancel/secondary action; muted when disabled.
 */
export function HeaderButton({
  label,
  onPress,
  disabled,
  tone = 'primary',
  accessibilityLabel,
}: {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  tone?: 'primary' | 'neutral';
  accessibilityLabel?: string;
}) {
  const color = disabled
    ? 'text-muted-foreground'
    : tone === 'primary'
      ? 'text-primary'
      : 'text-foreground';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
    >
      <Text className={cn('text-lg', tone === 'primary' ? 'font-semibold' : 'font-normal', color)}>
        {label}
      </Text>
    </Pressable>
  );
}
