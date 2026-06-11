import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { router, Stack } from 'expo-router';
import { useForm } from 'react-hook-form';
import { ScrollView } from 'react-native';

import { ExerciseBaseFields } from '@/components/exercise-base-fields';
import { HeaderButton } from '@/components/ui/header-button';
import { Screen } from '@/components/ui/screen';
import { createCustomExercise, exercisesQueryKey } from '@/data/exercises';
import { exerciseFormSchema, type ExerciseFormValues } from '@/lib/exercise-schema';

/**
 * Create custom exercise form (M4.1, US-4). Captures name, category, and an
 * optional type, validated by the shared {@link exerciseFormSchema} via
 * `zodResolver`; `Create` stays disabled until the schema passes. On submit it
 * persists a custom exercise (`isCustom: true`) and invalidates the catalog so
 * the list refetches, then dismisses. Presented as a modal sheet (registered in
 * `_layout.tsx`); the entry point that opens it is M4.3.
 */
export default function NewExerciseScreen() {
  const queryClient = useQueryClient();
  const { control, handleSubmit, formState } = useForm<ExerciseFormValues>({
    resolver: zodResolver(exerciseFormSchema),
    mode: 'onChange',
    defaultValues: { name: '', category: 'Gym', type: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    await createCustomExercise(values);
    await queryClient.invalidateQueries({ queryKey: exercisesQueryKey });
    router.back();
  });

  // `Create` is gated on schema validity and serialises against an in-flight
  // submit so a double-tap cannot insert twice.
  const canSubmit = formState.isValid && !formState.isSubmitting;

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          title: 'New Exercise',
          headerLeft: () => (
            <HeaderButton label="Cancel" tone="neutral" onPress={() => router.back()} />
          ),
          headerRight: () => (
            <HeaderButton
              label={formState.isSubmitting ? 'Saving…' : 'Create'}
              disabled={!canSubmit}
              onPress={onSubmit}
            />
          ),
        }}
      />

      <ScrollView contentContainerClassName="gap-8 px-6 py-6">
        <ExerciseBaseFields control={control} />
      </ScrollView>
    </Screen>
  );
}
