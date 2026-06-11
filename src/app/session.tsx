import { Stack, router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { IconButton } from '@/components/ui/icon-button';
import { Loading } from '@/components/ui/loading';
import { Screen } from '@/components/ui/screen';
import { SectionLabel } from '@/components/ui/section-label';
import { Text } from '@/components/ui/text';
import { useExercises } from '@/data/exercises';
import {
  activeSessionQueryKey,
  updateSessionSets,
  type SessionSet,
  useActiveSession,
} from '@/data/sessions';
import { buildExerciseGroups, setChipLabel } from '@/lib/session-groups';
import { formatWeight, type Unit } from '@/lib/units';
import type { Exercise } from '@/db/schema';

/**
 * A set the user is about to log, before the session assigns it an `order` and
 * stamps the `exerciseId`. Mirrors {@link SessionSet}'s discriminated union.
 */
type DraftSet =
  | { category: 'Gym'; weight: number; reps: number }
  | { category: 'Cardio'; durationSec: number };

// Stepper increments / floors. Weight in the user's unit, reps a whole count,
// Cardio time split into a minutes and a seconds stepper.
const WEIGHT_STEP = 2.5;
const REPS_STEP = 1;
const SECONDS_STEP = 15;

/**
 * One labelled value with − / + controls (the per-set logging affordance from
 * the wireframe). Stepper-based so we never feed a styled class to RN's
 * `TextInput` (the SDK 56 `path.split` crash gotcha in Stack Deviations).
 */
function Stepper({
  label,
  value,
  disabled,
  onDecrement,
  onIncrement,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onDecrement: () => void;
  onIncrement: () => void;
}) {
  return (
    <View className="flex-1 gap-2">
      <SectionLabel>{label}</SectionLabel>
      <Card elevation="sm" className="flex-row items-center justify-between px-2 py-2">
        <IconButton
          name="minus"
          accessibilityLabel={`Decrease ${label}`}
          disabled={disabled}
          onPress={onDecrement}
        />
        <Text variant="title2" style={{ fontVariant: ['tabular-nums'] }}>
          {value}
        </Text>
        <IconButton
          name="plus"
          accessibilityLabel={`Increase ${label}`}
          disabled={disabled}
          onPress={onIncrement}
        />
      </Card>
    </View>
  );
}

/** Gym logging inputs: weight + reps steppers, committed via "Log set". */
const GymLogForm = memo(function GymLogForm({
  exerciseId,
  disabled,
  isEditing,
  unit,
  initialWeight = 20,
  initialReps = 8,
  onLog,
}: {
  exerciseId: number;
  disabled: boolean;
  isEditing: boolean;
  unit: Unit;
  initialWeight?: number;
  initialReps?: number;
  onLog: (exerciseId: number, draft: DraftSet) => void;
}) {
  const [weight, setWeight] = useState(initialWeight);
  const [reps, setReps] = useState(initialReps);
  return (
    <View className="gap-3">
      <View className="flex-row gap-3">
        <Stepper
          label="Weight"
          value={formatWeight(weight, unit)}
          disabled={disabled}
          onDecrement={() => setWeight((w) => Math.max(0, w - WEIGHT_STEP))}
          onIncrement={() => setWeight((w) => w + WEIGHT_STEP)}
        />
        <Stepper
          label="Reps"
          value={`${reps}`}
          disabled={disabled}
          onDecrement={() => setReps((r) => Math.max(0, r - REPS_STEP))}
          onIncrement={() => setReps((r) => r + REPS_STEP)}
        />
      </View>
      <Button
        disabled={disabled}
        onPress={() => onLog(exerciseId, { category: 'Gym', weight, reps })}
      >
        <Icon
          name={isEditing ? 'checkmark' : 'plus'}
          size={16}
          color="primaryForeground"
          weight="bold"
        />
        <Text>{isEditing ? 'Update set' : 'Log set'}</Text>
      </Button>
    </View>
  );
});

/**
 * Cardio logging inputs: minutes + seconds steppers over a single `durationSec`
 * source of truth, so every transition is a pure function of the committed value
 * (no cross-`setState` stale-closure reads). Minutes step by 60s, seconds by
 * {@link SECONDS_STEP}; both floor at 0, and a seconds decrement naturally
 * borrows from the minutes (e.g. 5:00 → 4:45).
 */
const CardioLogForm = memo(function CardioLogForm({
  exerciseId,
  disabled,
  isEditing,
  initialDurationSec = 5 * 60,
  onLog,
}: {
  exerciseId: number;
  disabled: boolean;
  isEditing: boolean;
  initialDurationSec?: number;
  onLog: (exerciseId: number, draft: DraftSet) => void;
}) {
  const [durationSec, setDurationSec] = useState(initialDurationSec);
  const minutes = Math.floor(durationSec / 60);
  const seconds = durationSec % 60;
  return (
    <View className="gap-3">
      <View className="flex-row gap-3">
        <Stepper
          label="Minutes"
          value={`${minutes}`}
          disabled={disabled}
          onDecrement={() => setDurationSec((d) => Math.max(0, d - 60))}
          onIncrement={() => setDurationSec((d) => d + 60)}
        />
        <Stepper
          label="Seconds"
          value={seconds.toString().padStart(2, '0')}
          disabled={disabled}
          onDecrement={() => setDurationSec((d) => Math.max(0, d - SECONDS_STEP))}
          onIncrement={() => setDurationSec((d) => d + SECONDS_STEP)}
        />
      </View>
      <Button
        disabled={disabled || durationSec === 0}
        onPress={() => onLog(exerciseId, { category: 'Cardio', durationSec })}
      >
        <Icon
          name={isEditing ? 'checkmark' : 'plus'}
          size={16}
          color="primaryForeground"
          weight="bold"
        />
        <Text>{isEditing ? 'Update set' : 'Log set'}</Text>
      </Button>
    </View>
  );
});

/** Format elapsed milliseconds as `mm:ss` (or `h:mm:ss` past an hour). */
function formatElapsed(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  const mm = minutes.toString().padStart(2, '0');
  const ss = seconds.toString().padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Live `mm:ss` elapsed since `startIso`, ticking once a second. */
function useElapsed(startIso: string | undefined): string {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    // No session means nothing to tick for; skip the interval entirely.
    if (startIso === undefined) {
      return;
    }
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startIso]);
  if (startIso === undefined) {
    return '00:00';
  }
  return formatElapsed(now - new Date(startIso).getTime());
}

/**
 * Active-session screen (US-2): the active workout the user is logging into.
 * A root `Stack.Screen` (registered in `_layout.tsx`) so `router.push('/session')`
 * works outside the tabs. Reads the single active session; per-set logging
 * (M2.4) and add-exercise (M2.3) extend it. "Finish workout" pushes the M2.7
 * summary screen (`/session-summary`), which owns the persist + clear.
 */
export default function SessionScreen() {
  const queryClient = useQueryClient();
  const { data: session, isLoading } = useActiveSession();
  const { data: exercises } = useExercises();
  // The exercise id whose set is mid-write, so its inputs disable until the
  // persisted session refetches; `null` when no log is in flight.
  const [loggingId, setLoggingId] = useState<number | null>(null);
  // The set.order being deleted (gates all controls until the write settles).
  const [deletingOrder, setDeletingOrder] = useState<number | null>(null);
  // The set the user tapped to edit; pre-fills the form. `null` = new-set mode.
  const [editingSet, setEditingSet] = useState<{ exerciseId: number; set: SessionSet } | null>(
    null,
  );

  const isBusy = loggingId !== null || deletingOrder !== null;

  const elapsed = useElapsed(session?.date);

  const exerciseById = useMemo(() => {
    const map = new Map<number, Exercise>();
    for (const exercise of exercises ?? []) {
      map.set(exercise.id, exercise);
    }
    return map;
  }, [exercises]);

  const groups = useMemo(
    () => (session ? buildExerciseGroups(session.exerciseIds, session.sets, exerciseById) : []),
    [session, exerciseById],
  );

  const handleLogSet = useCallback(
    async (exerciseId: number, draft: DraftSet) => {
      // Ignore while another log/delete is in flight, so writes never interleave.
      if (!session || loggingId !== null || deletingOrder !== null) {
        return;
      }
      setLoggingId(exerciseId);
      try {
        let nextSets: SessionSet[];
        if (editingSet && editingSet.exerciseId === exerciseId) {
          // Replace the existing set in-place, preserving its order.
          const { order } = editingSet.set;
          nextSets = session.sets.map((s) => {
            if (s.order !== order) return s;
            return draft.category === 'Gym'
              ? { category: 'Gym', exerciseId, order, weight: draft.weight, reps: draft.reps }
              : { category: 'Cardio', exerciseId, order, durationSec: draft.durationSec };
          });
        } else {
          // `order` is the set's 0-based position within the whole session.
          const order = session.sets.length;
          const newSet: SessionSet =
            draft.category === 'Gym'
              ? { category: 'Gym', exerciseId, order, weight: draft.weight, reps: draft.reps }
              : { category: 'Cardio', exerciseId, order, durationSec: draft.durationSec };
          nextSets = [...session.sets, newSet];
        }
        await updateSessionSets(session.id, nextSets);
        await queryClient.invalidateQueries({ queryKey: activeSessionQueryKey });
        // Clear edit mode only after the write succeeds; on failure the form
        // keeps the original values so the user can retry.
        setEditingSet(null);
      } finally {
        setLoggingId(null);
      }
    },
    [session, loggingId, deletingOrder, editingSet, queryClient],
  );

  const handleDeleteSet = useCallback(
    async (order: number) => {
      if (!session || loggingId !== null || deletingOrder !== null) {
        return;
      }
      setDeletingOrder(order);
      try {
        const nextSets = session.sets.filter((s) => s.order !== order);
        await updateSessionSets(session.id, nextSets);
        await queryClient.invalidateQueries({ queryKey: activeSessionQueryKey });
        // Clear edit mode only after success so a failed delete does not lose
        // the user's in-progress edit context.
        if (editingSet?.set.order === order) {
          setEditingSet(null);
        }
      } finally {
        setDeletingOrder(null);
      }
    },
    [session, loggingId, deletingOrder, editingSet, queryClient],
  );

  const handleFinish = useCallback(() => {
    // Don't leave for the summary mid-write; the summary snapshots the session,
    // so an in-flight set would not be reflected. The summary screen owns the
    // actual persist + clear of the active session (the "Save Workout" action).
    if (!session || isBusy) {
      return;
    }
    router.push('/session-summary');
  }, [session, isBusy]);

  // Stable so the header does not re-create its buttons on every timer tick.
  const renderClose = useCallback(
    () => (
      <Pressable
        hitSlop={12}
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Close workout"
      >
        <Icon name="xmark" size={18} color="primary" weight="semibold" />
      </Pressable>
    ),
    [],
  );

  const renderAddExercise = useCallback(
    () => (
      <Pressable
        hitSlop={12}
        onPress={() => router.push('/exercise-picker')}
        accessibilityRole="button"
        accessibilityLabel="Add exercise"
      >
        <Icon name="plus" size={20} color="primary" weight="semibold" />
      </Pressable>
    ),
    [],
  );

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: elapsed,
          headerBackVisible: false,
          headerLeft: renderClose,
          // Only offer add-exercise once a session exists to add to.
          headerRight: session ? renderAddExercise : undefined,
        }}
      />

      {isLoading ? (
        <Loading />
      ) : !session ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text variant="body" className="text-muted-foreground">
            No active session
          </Text>
        </View>
      ) : (
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerClassName="gap-5 px-6 py-6">
            {groups.length === 0 ? (
              <View className="items-center gap-4 py-16">
                <View className="h-16 w-16 items-center justify-center rounded-full bg-accent">
                  <Icon name="dumbbell" size={30} color="mutedForeground" weight="regular" />
                </View>
                <View className="items-center gap-1">
                  <Text variant="title2">Workout started</Text>
                  <Text variant="callout" className="text-center text-muted-foreground">
                    Add an exercise to start logging sets.
                  </Text>
                </View>
                <Button size="lg" onPress={() => router.push('/exercise-picker')}>
                  <Icon name="plus" size={18} color="primaryForeground" />
                  <Text>Add exercise</Text>
                </Button>
              </View>
            ) : (
              groups.map((group) => (
                <Card key={group.exerciseId} className="gap-4 p-4">
                  <Text variant="headline">{group.name}</Text>
                  {group.sets.length > 0 ? (
                    <>
                      <SectionLabel>Sets</SectionLabel>
                      <View className="flex-row flex-wrap gap-2">
                        {group.sets.map((set) => {
                          const isThisEditing =
                            editingSet?.exerciseId === group.exerciseId &&
                            editingSet.set.order === set.order;
                          const isThisDeleting = deletingOrder === set.order;
                          return (
                            <View
                              key={set.order}
                              className={
                                isThisEditing
                                  ? 'flex-row items-center overflow-hidden rounded-full bg-primary/15'
                                  : 'flex-row items-center overflow-hidden rounded-full bg-accent'
                              }
                            >
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Edit set ${setChipLabel(set, session.unit)}`}
                                hitSlop={4}
                                disabled={isBusy}
                                onPress={() =>
                                  setEditingSet((prev) =>
                                    prev?.set.order === set.order
                                      ? null
                                      : { exerciseId: group.exerciseId, set },
                                  )
                                }
                                className="py-1.5 pl-3 pr-1.5"
                              >
                                <Text
                                  variant="footnote"
                                  className={
                                    isThisEditing
                                      ? 'font-semibold text-primary'
                                      : 'text-accent-foreground'
                                  }
                                >
                                  {setChipLabel(set, session.unit)}
                                </Text>
                              </Pressable>
                              <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={`Delete set ${setChipLabel(set, session.unit)}`}
                                hitSlop={4}
                                disabled={isBusy}
                                onPress={() => handleDeleteSet(set.order)}
                                className={
                                  isThisDeleting ? 'py-1.5 pl-1 pr-2.5 opacity-40' : 'py-1.5 pl-1 pr-2.5'
                                }
                              >
                                <Icon name="xmark" size={11} color="mutedForeground" weight="bold" />
                              </Pressable>
                            </View>
                          );
                        })}
                      </View>
                    </>
                  ) : null}
                  {group.category === 'Gym' ? (
                    <GymLogForm
                      key={
                        editingSet?.exerciseId === group.exerciseId
                          ? `edit-${editingSet.set.order}`
                          : 'new'
                      }
                      exerciseId={group.exerciseId}
                      disabled={isBusy}
                      unit={session.unit}
                      isEditing={
                        editingSet?.exerciseId === group.exerciseId &&
                        editingSet.set.category === 'Gym'
                      }
                      initialWeight={
                        editingSet?.exerciseId === group.exerciseId &&
                        editingSet.set.category === 'Gym'
                          ? editingSet.set.weight
                          : undefined
                      }
                      initialReps={
                        editingSet?.exerciseId === group.exerciseId &&
                        editingSet.set.category === 'Gym'
                          ? editingSet.set.reps
                          : undefined
                      }
                      onLog={handleLogSet}
                    />
                  ) : group.category === 'Cardio' ? (
                    <CardioLogForm
                      key={
                        editingSet?.exerciseId === group.exerciseId
                          ? `edit-${editingSet.set.order}`
                          : 'new'
                      }
                      exerciseId={group.exerciseId}
                      disabled={isBusy}
                      isEditing={
                        editingSet?.exerciseId === group.exerciseId &&
                        editingSet.set.category === 'Cardio'
                      }
                      initialDurationSec={
                        editingSet?.exerciseId === group.exerciseId &&
                        editingSet.set.category === 'Cardio'
                          ? editingSet.set.durationSec
                          : undefined
                      }
                      onLog={handleLogSet}
                    />
                  ) : null}
                </Card>
              ))
            )}
          </ScrollView>

          <View className="border-t border-border px-6 pb-2 pt-4">
            <Button size="lg" variant="outline" onPress={handleFinish} disabled={isBusy}>
              <Icon name="flag.checkered" size={18} color="foreground" />
              <Text>Finish workout</Text>
            </Button>
          </View>
        </View>
      )}
    </Screen>
  );
}
