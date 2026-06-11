import { cva, type VariantProps } from 'class-variance-authority';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  useColorScheme,
  type PressableProps,
} from 'react-native';

import { TextClassContext } from '@/components/ui/text';
import { THEME } from '@/lib/theme';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'flex-row items-center justify-center gap-2 rounded-md disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-primary active:opacity-90',
        destructive: 'bg-destructive active:opacity-90',
        outline: 'border border-border bg-card active:bg-accent',
        secondary: 'bg-secondary active:opacity-90',
        ghost: 'active:bg-accent',
      },
      size: {
        // default meets the 44pt iOS minimum touch target; lg is the 56pt CTA.
        default: 'h-11 px-5',
        sm: 'h-9 px-3',
        lg: 'h-14 px-6',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

const buttonTextVariants = cva('text-[15px] font-semibold', {
  variants: {
    variant: {
      default: 'text-primary-foreground',
      destructive: 'text-destructive-foreground',
      outline: 'text-foreground',
      secondary: 'text-secondary-foreground',
      ghost: 'text-foreground',
    },
  },
  defaultVariants: { variant: 'default' },
});

type ButtonProps = PressableProps &
  VariantProps<typeof buttonVariants> & {
    className?: string;
    /** Shows a spinner and disables the button while an action is in flight. */
    loading?: boolean;
  };

/** Spinner tint matches the button's text color so it reads on every variant. */
function useSpinnerColor(variant: ButtonProps['variant']): string {
  const scheme = useColorScheme();
  const theme = scheme === 'dark' ? THEME.dark : THEME.light;
  if (variant === 'default' || variant === 'destructive') {
    return THEME.light.primaryForeground; // white on filled buttons (both modes)
  }
  return theme.foreground;
}

function Button({ className, variant, size, loading, disabled, children, ...props }: ButtonProps) {
  const spinnerColor = useSpinnerColor(variant);
  return (
    <TextClassContext.Provider value={buttonTextVariants({ variant })}>
      <Pressable
        disabled={disabled || loading}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {/* Keep children mounted (layout stable) but hidden under the spinner. */}
        {loading ? (
          <View style={StyleSheet.absoluteFill} className="items-center justify-center">
            <ActivityIndicator color={spinnerColor} />
          </View>
        ) : null}
        <View className={cn('flex-row items-center gap-2', loading && 'opacity-0')}>
          {children as React.ReactNode}
        </View>
      </Pressable>
    </TextClassContext.Provider>
  );
}

export { Button, buttonTextVariants, buttonVariants };
