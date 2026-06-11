import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';

import { ExerciseSetGroups, SummaryMetrics } from '@/components/session-summary-view';
import { EmptyState } from '@/components/ui/empty-state';
import { Loading } from '@/components/ui/loading';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { useExerciseById } from '@/data/exercises';
import { useSession } from '@/data/sessions';
import { buildExerciseGroups } from '@/lib/session-groups';

/** Long date label for the detail subtitle, e.g. `Mon, Jun 3, 2:30 PM`. */
function detailDateLabel(date: Date): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/**
 * Read-only session detail screen (US-3, M3.2). Reached from a history row with
 * an `id` route param; renders a completed session's metrics and every exercise
 * with its logged sets, reusing the finish-summary layout (`SummaryMetrics` +
 * `ExerciseSetGroups`) without the Save/Resume actions. A root `Stack.Screen`
 * registered in `_layout.tsx`.
 */
export default function SessionDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  // Session ids are positive autoincrement; reject NaN / 0 / negatives at the
  // param boundary so a bad route param never reaches the DB.
  const parsed = id !== undefined ? Number(id) : NaN;
  const sessionId = Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
  const { data: session, isLoading } = useSession(sessionId);
  const exerciseById = useExerciseById();

  // Only exercises with at least one logged set appear in the breakdown, matching
  // the sets-based exercise count in the summary (M2.7 convention).
  const groups = useMemo(
    () =>
      session
        ? buildExerciseGroups(session.exerciseIds, session.sets, exerciseById ?? new Map()).filter(
            (group) => group.sets.length > 0,
          )
        : [],
    [session, exerciseById],
  );

  // A completed session has a summary; an active one (no summary) or a missing
  // id renders the not-found state rather than a partial view.
  const summary = session?.summary ?? null;

  return (
    <Screen>
      {isLoading ? (
        <Loading />
      ) : !session || summary === null ? (
        <EmptyState title="Session not found" icon="questionmark.circle" muted />
      ) : (
        <ScrollView contentContainerClassName="gap-8 px-6 py-6">
          <Text variant="footnote" className="text-muted-foreground">
            {detailDateLabel(new Date(summary.completedAt))}
          </Text>

          <SummaryMetrics summary={summary} unit={session.unit} />

          {groups.length === 0 ? (
            <View className="items-center py-8">
              <Text variant="callout" className="text-muted-foreground">
                No sets logged
              </Text>
            </View>
          ) : (
            <ExerciseSetGroups groups={groups} unit={session.unit} />
          )}
        </ScrollView>
      )}
    </Screen>
  );
}
