import { type SFSymbol } from 'expo-symbols';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

/**
 * Centered empty/zero-data state: an optional icon, a title, an optional muted
 * hint, and an optional action (e.g. a CTA button), filling the available space.
 * Used when a list has no rows to show (catalog empty, history empty, search
 * no-match). Muted tokens keep it legible in dark mode.
 *
 * `muted` renders the title itself in the muted color: used for the plain
 * "nothing here yet" case where there is no follow-up hint, distinct from the
 * no-match case which keeps a foreground title plus a muted explanatory hint.
 */
export function EmptyState({
  title,
  hint,
  icon,
  action,
  muted = false,
}: {
  title: string;
  hint?: string;
  icon?: SFSymbol;
  action?: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <View className="flex-1 items-center justify-center gap-3 px-8">
      {icon ? <Icon name={icon} size={44} color="mutedForeground" weight="regular" /> : null}
      <Text
        variant="headline"
        className={muted ? 'text-center text-muted-foreground' : 'text-center text-foreground'}
      >
        {title}
      </Text>
      {hint ? (
        <Text variant="callout" className="text-center text-muted-foreground">
          {hint}
        </Text>
      ) : null}
      {action ? <View className="pt-2">{action}</View> : null}
    </View>
  );
}

/**
 * Empty state for a search-filtered list: distinguishes "nothing here yet" (no
 * query) from "your search matched nothing" so a non-matching search is never an
 * unexplained blank screen (M1.4). Shared by the catalog and picker lists, which
 * filter the same exercise data the same way.
 */
export function SearchEmptyState({
  query,
  emptyTitle,
}: {
  query: string;
  emptyTitle: string;
}) {
  const trimmed = query.trim();
  if (trimmed === '') {
    return <EmptyState title={emptyTitle} icon="dumbbell" muted />;
  }
  return (
    <EmptyState
      title="No matching exercises"
      hint={`Nothing matches “${trimmed}”.`}
      icon="magnifyingglass"
    />
  );
}
