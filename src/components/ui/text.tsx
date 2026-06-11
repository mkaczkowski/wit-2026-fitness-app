import * as React from 'react';
import { Text as RNText, type TextProps } from 'react-native';

import { cn } from '@/lib/utils';

// Lets a parent (e.g. Button) push text classes down to a nested <Text> via context.
const TextClassContext = React.createContext<string | undefined>(undefined);

/**
 * iOS-aligned type scale (UI Guidelines "Typography & fonts"). Each preset sets
 * size + line-height + weight + tracking only; color stays on the base
 * `text-foreground` default and is overridable via `className`. Reach for a
 * variant instead of hand-rolling `text-3xl font-bold` so the hierarchy stays
 * consistent across screens.
 */
const TEXT_VARIANTS = {
  largeTitle: 'text-[34px] leading-[41px] font-bold tracking-tight',
  title: 'text-[28px] leading-[34px] font-bold tracking-tight',
  title2: 'text-[22px] leading-7 font-semibold',
  headline: 'text-[17px] leading-[22px] font-semibold',
  body: 'text-[17px] leading-6',
  callout: 'text-[15px] leading-5',
  footnote: 'text-[13px] leading-[18px]',
  caption: 'text-xs leading-4',
  metric: 'text-[34px] leading-[36px] font-bold tracking-tight',
} as const;

type TextVariant = keyof typeof TEXT_VARIANTS;

type Props = TextProps & { className?: string; variant?: TextVariant };

function Text({ className, variant = 'body', ...props }: Props) {
  const textClass = React.useContext(TextClassContext);
  return (
    <RNText
      className={cn('text-foreground', TEXT_VARIANTS[variant], textClass, className)}
      {...props}
    />
  );
}

export { Text, TextClassContext, TEXT_VARIANTS };
export type { TextVariant };
