import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

/**
 * Overline label that introduces a section or form field group, e.g. `Cardio`,
 * `Basics`, `Today`. The uppercase-muted treatment was repeated inline across
 * the catalog, history, picker and exercise-form screens; this is the single
 * source of truth for it. Pass `className` to extend (merged via `cn`).
 */
export function SectionLabel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Text
      variant="caption"
      className={cn(
        'font-semibold uppercase tracking-[0.5px] text-muted-foreground',
        className,
      )}
    >
      {children}
    </Text>
  );
}
