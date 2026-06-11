import { Controller, type Control, type Path } from 'react-hook-form';
import { Pressable, View } from 'react-native';

import { SectionLabel } from '@/components/ui/section-label';
import { Text } from '@/components/ui/text';
import { TextInput } from '@/components/ui/text-input';
import { EXERCISE_CATEGORIES, type ExerciseFormValues } from '@/lib/exercise-schema';

/**
 * Name / Category / Type fields shared by the create-exercise form (M4.1,
 * `new-exercise.tsx`) and the edit form (M4.4, `edit-exercise.tsx`), which were
 * previously duplicated verbatim (M4.5). Generic over any form whose values
 * extend {@link ExerciseFormValues}, so the edit form (which appends an
 * `instructions` field with its own `Controller`) reuses these with its own
 * `Control<ExerciseEditValues>`. The base field names live on every such form,
 * so the `Path<T>` assertions are sound.
 */
export function ExerciseBaseFields<T extends ExerciseFormValues>({
  control,
}: {
  control: Control<T>;
}) {
  return (
    <>
      <View className="gap-2">
        <SectionLabel>Basics</SectionLabel>
        <Controller
          control={control}
          name={'name' as Path<T>}
          render={({ field, fieldState }) => (
            <View className="gap-1">
              <TextInput
                value={field.value as string}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                placeholder="e.g. Bench Press"
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="done"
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

      <View className="gap-2">
        <SectionLabel>Category</SectionLabel>
        <Controller
          control={control}
          name={'category' as Path<T>}
          render={({ field }) => (
            <View className="flex-row gap-3">
              {EXERCISE_CATEGORIES.map((category) => {
                const selected = field.value === category;
                return (
                  <Pressable
                    key={category}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => field.onChange(category)}
                    className={
                      selected
                        ? 'h-12 flex-1 items-center justify-center rounded-md bg-primary active:opacity-90'
                        : 'h-12 flex-1 items-center justify-center rounded-md border border-border bg-card active:opacity-80'
                    }
                  >
                    <Text
                      variant="headline"
                      className={selected ? 'text-primary-foreground' : 'text-foreground'}
                    >
                      {category}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        />
      </View>

      <View className="gap-2">
        <SectionLabel>Type</SectionLabel>
        <Controller
          control={control}
          name={'type' as Path<T>}
          render={({ field, fieldState }) => (
            <View className="gap-1">
              <TextInput
                value={field.value as string}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                placeholder="e.g. Chest, Running (optional)"
                autoCapitalize="words"
                autoCorrect={false}
                returnKeyType="done"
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
    </>
  );
}
