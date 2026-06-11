import { type AccessibilityRole, Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { SHADOW } from '@/lib/theme';
import { cn } from '@/lib/utils';

/** Trailing affordance for a navigable {@link ListRow} (pushes a detail route). */
export function Chevron() {
  return <Icon name="chevron.right" size={16} color="mutedForeground" weight="semibold" />;
}

/**
 * One tappable card row in a vertical list: an elevated `bg-card` surface (iOS
 * radius + soft shadow) with left content that flexes and an optional `trailing`
 * affordance (a {@link Chevron} for navigation, a status label, a checkmark).
 * This shell was repeated verbatim across the catalog, history and picker lists;
 * the row's *contents* still differ per screen, so they stay as `children`.
 *
 * `accessible` is forwarded so a row can opt out of the a11y collapse (Maestro
 * needs `accessible={false}` to see the child `Text` nodes); `accessibilityRole`
 * defaults to `button` for tappable rows.
 */
export function ListRow({
  children,
  trailing,
  onPress,
  disabled,
  accessible,
  accessibilityRole = 'button',
  accessibilityLabel,
  className,
}: {
  children: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  accessible?: boolean;
  accessibilityRole?: AccessibilityRole;
  accessibilityLabel?: string;
  className?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessible={accessible}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      style={SHADOW.sm}
      className={cn(
        'min-h-[56px] flex-row items-center justify-between gap-3 rounded-lg bg-card px-4 py-4 active:opacity-80',
        className,
      )}
    >
      <View className="flex-1 gap-1">{children}</View>
      {trailing}
    </Pressable>
  );
}
