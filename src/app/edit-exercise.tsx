import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, View } from 'react-native';

import { ExerciseBaseFields } from '@/components/exercise-base-fields';
import { EmptyState } from '@/components/ui/empty-state';
import { HeaderButton } from '@/components/ui/header-button';
import { Loading } from '@/components/ui/loading';
import { Screen } from '@/components/ui/screen';
import { SectionLabel } from '@/components/ui/section-label';
import { Text } from '@/components/ui/text';
import { TextInput } from '@/components/ui/text-input';
import { exercisesQueryKey, updateExercise, useExercise } from '@/data/exercises';
import { exerciseEditSchema, type ExerciseEditValues } from '@/lib/exercise-schema';
import { parseRouteId } from '@/lib/route-params';

/**
 * Edit exercise screen (M4.4, US-5). Reached from the detail screen's edit
 * button with an `id` route param. Reuses the create form's shared Zod schema
 * (extended with `instructions`) and field layout, pre-filled with the exercise's
 * current values; `Save` stays disabled until the schema passes. On submit it
 * persists via {@link updateExercise} and invalidates the catalog so both the
 * list and the detail refetch, then dismisses. Presented as a modal sheet
 * (registered in `_layout.tsx`).
 */
export default function EditExerciseScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data: exercise, isLoading } = useExercise(parseRouteId(id));

  const queryClient = useQueryClient();
  const { control, handleSubmit, formState, trigger } = useForm<ExerciseEditValues>({
    resolver: zodResolver(exerciseEditSchema),
    mode: 'onChange',
    // RHF resets to `values` when the row resolves from cache (async prefill).
    values: exercise
      ? {
          name: exercise.name,
          category: exercise.category,
          type: exercise.type,
          instructions: exercise.instructions,
        }
      : undefined,
  });

  // onChange mode does not validate on mount, so without this the pre-filled
  // (already valid) form would render with Save disabled until a field changes.
  useEffect(() => {
    if (exercise) void trigger();
  }, [exercise, trigger]);

  const onSubmit = handleSubmit(async (values) => {
    if (!exercise) return;
    await updateExercise(exercise.id, values);
    await queryClient.invalidateQueries({ queryKey: exercisesQueryKey });
    router.back();
  });

  const canSubmit = exercise !== undefined && formState.isValid && !formState.isSubmitting;

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          title: 'Edit Exercise',
          headerLeft: () => (
            <HeaderButton label="Cancel" tone="neutral" onPress={() => router.back()} />
          ),
          headerRight: () => (
            <HeaderButton
              label={formState.isSubmitting ? 'Saving…' : 'Save'}
              disabled={!canSubmit}
              onPress={onSubmit}
            />
          ),
        }}
      />

      {isLoading ? (
        <Loading />
      ) : exercise === undefined ? (
        <EmptyState title="Exercise not found" icon="questionmark.circle" muted />
      ) : (
        <ScrollView contentContainerClassName="gap-8 px-6 py-6">
          <ExerciseBaseFields control={control} />

          <View className="gap-2">
            <SectionLabel>Instructions</SectionLabel>
            <Controller
              control={control}
              name="instructions"
              render={({ field, fieldState }) => (
                <View className="gap-1">
                  <TextInput
                    value={field.value}
                    onChangeText={field.onChange}
                    onBlur={field.onBlur}
                    placeholder="How to perform this exercise (optional)"
                    multiline
                    style={{ minHeight: 96, textAlignVertical: 'top' }}
                    autoCapitalize="sentences"
                  />
                  {fieldState.error ? (
                    <Text variant="caption" className="text-destructive">
                      {fieldState.error.message}
                    </Text>
                  ) : null}
                </View>
              )}
            />
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}
