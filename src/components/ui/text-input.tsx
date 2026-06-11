import { type SFSymbol } from 'expo-symbols';
import * as React from 'react';
import { TextInput as RNTextInput, View, useColorScheme, type TextInputProps } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { THEME } from '@/lib/theme';
import { cn } from '@/lib/utils';

type Props = TextInputProps & {
  /** Classes for the wrapper View (border, fill, padding, sizing). */
  className?: string;
  /** Optional leading SF Symbol (e.g. a search magnifier). */
  leadingIcon?: SFSymbol;
};

/**
 * TextInput wrapper that sidesteps the react-native-css `path.split` crash
 * (Stack Deviations): RN's `TextInput` throws when given a real style class
 * (font-size/weight/align/min-w). So all visual chrome lives on the wrapper
 * `View` via `className`, and the inner `TextInput` receives only resolved
 * `style` values (text color + size) plus a `placeholderTextColor` from the
 * runtime theme mirror, which keeps it reactive to the system color scheme.
 *
 * Focused state lifts the border to the brand ring; pass `leadingIcon` for the
 * search field treatment. Import this everywhere instead of react-native's
 * `TextInput`.
 */
function TextInput({ className, style, leadingIcon, onFocus, onBlur, ...props }: Props) {
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? THEME.dark : THEME.light;
  const [focused, setFocused] = React.useState(false);
  return (
    <View
      className={cn(
        'min-h-[44px] flex-row items-center gap-2 rounded-md border bg-card px-3',
        focused ? 'border-primary' : 'border-border',
        className,
      )}
    >
      {leadingIcon ? <Icon name={leadingIcon} size={18} color="mutedForeground" /> : null}
      <RNTextInput
        placeholderTextColor={theme.mutedForeground}
        style={[{ flex: 1, color: theme.foreground, fontSize: 17, paddingVertical: 11 }, style]}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        {...props}
      />
    </View>
  );
}

export { TextInput };
