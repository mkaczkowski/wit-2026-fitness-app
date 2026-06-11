import { Stack, router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { ExerciseSetGroups, SummaryMetrics } from '@/components/session-summary-view';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Loading } from '@/components/ui/loading';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { useExerciseById } from '@/data/exercises';
import {
  activeSessionQueryKey,
  finishSession,
  sessionHistoryQueryKey,
  summarizeSession,
  useActiveSession,
} from '@/data/sessions';
import { buildExerciseGroups } from '@/lib/session-groups';

/**
 * Finish summary screen (US-2, M2.7): a preview of the active session's totals
 * before it is saved. A root `Stack.Screen` (registered in `_layout.tsx`) pushed
 * from the active-session screen's "Finish workout" action. The session stays
 * active and resumable until the user taps "Save Workout", which persists the
 * summary (moving the session into history) and clears the active state; "Resume
 * workout" returns to the active session unchanged.
 */
export default function SessionSummaryScreen() {
  const queryClient = useQueryClient();
  const { data: session, isLoading } = useActiveSession();
  const exerciseById = useExerciseById();
  const [isSaving, setIsSaving] = useState(false);

  // Preview totals. `completedAt` is stamped here too but unused in display;
  // the saved instant comes from a fresh call in `handleSave`.
  const summary = useMemo(() => (session ? summarizeSession(session) : null), [session]);

  // Only exercises with at least one logged set appear in the breakdown, matching
  // the sets-based exercise count in the summary metrics.
  const groups = useMemo(
    () =>
      session
        ? buildExerciseGroups(session.exerciseIds, session.sets, exerciseById ?? new Map()).filter(
            (group) => group.sets.length > 0,
          )
        : [],
    [session, exerciseById],
  );

  const handleSave = useCallback(async () => {
    if (!session || isSaving) {
      return;
    }
    setIsSaving(true);
    try {
      await finishSession(session.id, summarizeSession(session));
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: activeSessionQueryKey }),
        queryClient.invalidateQueries({ queryKey: sessionHistoryQueryKey }),
      ]);
      // Pop both this screen and the now-finished active-session screen back to
      // the tabs; the active session is cleared, so returning to /session would
      // only show an empty "No active session" state.
      router.dismissAll();
    } finally {
      // Re-enable on failure so the user can retry; a thrown error still
      // propagates through `finally` (not silenced).
      setIsSaving(false);
    }
  }, [session, isSaving, queryClient]);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Training Summary' }} />

      {isLoading ? (
        <Loading />
      ) : !session || summary === null ? (
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text variant="body" className="text-muted-foreground">
            No active session
          </Text>
          <Button variant="outline" onPress={() => router.back()}>
            <Text>Back</Text>
          </Button>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerClassName="gap-8 px-6 py-6">
            <View className="items-center gap-3 pt-2">
              <View className="h-16 w-16 items-center justify-center rounded-full bg-success/15">
                <Icon name="checkmark" size={32} color="foreground" weight="bold" />
              </View>
              <Text variant="title2">Nice work</Text>
            </View>

            <SummaryMetrics summary={summary} unit={session.unit} />

            {groups.length === 0 ? (
              <View className="items-center gap-2 py-6">
                <Text variant="headline">No sets logged</Text>
                <Text variant="callout" className="text-center text-muted-foreground">
                  You can still save this workout, or resume to log some sets.
                </Text>
              </View>
            ) : (
              <ExerciseSetGroups groups={groups} unit={session.unit} />
            )}
          </ScrollView>

          <View className="gap-2 border-t border-border px-6 pb-2 pt-4">
            <Button size="lg" loading={isSaving} onPress={handleSave}>
              <Text>Save workout</Text>
            </Button>
            <Button variant="ghost" disabled={isSaving} onPress={() => router.back()}>
              <Text className="text-muted-foreground">Resume workout</Text>
            </Button>
          </View>
        </View>
      )}
    </Screen>
  );
}
