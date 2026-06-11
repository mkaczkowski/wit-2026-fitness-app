import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { SHADOW } from '@/lib/theme';
import { cn } from '@/lib/utils';

/** One choice in a {@link SegmentedControl}: the stored `value` and its label. */
export type SegmentedControlOption<T extends string> = { value: T; label: string };

/**
 * iOS-style inline segmented control: a `bg-muted` track holding equal-width
 * segments, the selected one raised on a `bg-card` surface. Generic over the
 * option value so it backs both the units (`kg`/`lb`) and theme
 * (`system`/`light`/`dark`) settings rows. Token-only and built from plain
 * `Pressable`/`View` (no Reanimated), so it sits in a row's trailing slot.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: readonly SegmentedControlOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
}) {
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      className="flex-row gap-0.5 rounded-md bg-muted p-0.5"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            // Skip re-selecting the active segment so a tap on it is a true
            // no-op (no redundant onChange / persist / refetch).
            onPress={() => {
              if (!selected) {
                onChange(option.value);
              }
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            style={selected ? SHADOW.sm : undefined}
            className={cn(
              'items-center justify-center rounded-sm px-3 py-1 active:opacity-80',
              selected && 'bg-card',
            )}
          >
            <Text
              variant="footnote"
              className={cn(
                selected ? 'font-semibold text-foreground' : 'text-muted-foreground',
              )}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
