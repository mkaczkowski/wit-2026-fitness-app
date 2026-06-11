import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { SearchEmptyState } from '@/components/ui/empty-state';
import { IconButton } from '@/components/ui/icon-button';
import { Chevron, ListRow } from '@/components/ui/list-row';
import { Loading } from '@/components/ui/loading';
import { Screen } from '@/components/ui/screen';
import { SectionLabel } from '@/components/ui/section-label';
import { Text } from '@/components/ui/text';
import { TextInput } from '@/components/ui/text-input';
import { useExercises } from '@/data/exercises';
import type { Exercise, ExerciseCategory } from '@/db/schema';

/** Catalog groupings rendered as sections, in display order. */
const CATEGORY_ORDER: ExerciseCategory[] = ['Cardio', 'Gym'];

type CategorySection = { category: ExerciseCategory; exercises: Exercise[] };

/** Split the catalog into Cardio/Gym sections, dropping empty ones. */
function groupByCategory(exercises: Exercise[]): CategorySection[] {
  return CATEGORY_ORDER.map((category) => ({
    category,
    exercises: exercises.filter((exercise) => exercise.category === category),
  })).filter((section) => section.exercises.length > 0);
}

/**
 * Marks a user-created exercise (`isCustom`) in the list so it reads as distinct
 * from the read-only seeded catalog (M4.2). Tokens keep it legible in dark mode.
 */
function CustomBadge() {
  return (
    <View className="rounded-full bg-muted px-2 py-0.5">
      <Text variant="caption" className="font-semibold uppercase tracking-[0.5px] text-muted-foreground">
        Custom
      </Text>
    </View>
  );
}

/**
 * Exercise list screen (US-1): the seeded catalog grouped by Cardio/Gym with
 * search-as-you-type filtering by name. A tab screen (registered in
 * `(tabs)/_layout.tsx`); tapping a row pushes the `/detail` route (a root
 * `Stack.Screen`, so navigation works from inside the tabs). The polished
 * no-results state (M1.4) renders query-aware copy in place of the rows so a
 * non-matching search is never a blank screen.
 */
export default function ExercisesScreen() {
  const { data: exercises, isLoading, error } = useExercises();
  const [query, setQuery] = useState('');

  // Surface a catalog read failure explicitly rather than rendering the empty
  // state, which would silently hide a corrupt DB / failed read (no-silent-
  // failure rule; mirrors the migration gate in `(tabs)/_layout.tsx`).
  if (error) {
    throw error;
  }

  const sections = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const catalog = exercises ?? [];
    const matched =
      normalized === ''
        ? catalog
        : catalog.filter((exercise) => exercise.name.toLowerCase().includes(normalized));
    return groupByCategory(matched);
  }, [exercises, query]);

  return (
    <Screen>
      <View style={{ flex: 1 }}>
        <View className="gap-4 px-6 pb-3 pt-4">
          <View className="flex-row items-center justify-between">
            <Text variant="largeTitle">Exercises</Text>
            <IconButton
              name="plus"
              variant="primary"
              accessibilityLabel="Add exercise"
              onPress={() => router.push('/new-exercise')}
            />
          </View>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search exercises"
            leadingIcon="magnifyingglass"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
            className="border-transparent bg-muted"
          />
        </View>

        {isLoading || exercises === undefined ? (
          <Loading />
        ) : sections.length === 0 ? (
          <SearchEmptyState query={query} emptyTitle="No exercises yet." />
        ) : (
          <ScrollView contentContainerClassName="gap-7 px-6 pb-8 pt-2">
            {sections.map((section) => (
              <View key={section.category} className="gap-3">
                <View className="flex-row items-center justify-between px-1">
                  <SectionLabel>{section.category}</SectionLabel>
                  <Text variant="caption" className="text-muted-foreground">
                    {section.exercises.length}
                  </Text>
                </View>
                {section.exercises.map((exercise) => (
                  <ListRow
                    key={exercise.id}
                    accessibilityLabel={
                      exercise.isCustom ? `${exercise.name} (custom)` : exercise.name
                    }
                    onPress={() =>
                      router.push({ pathname: '/detail', params: { id: String(exercise.id) } })
                    }
                    trailing={<Chevron />}
                  >
                    <View className="flex-row items-center gap-2">
                      <Text variant="headline">{exercise.name}</Text>
                      {exercise.isCustom ? <CustomBadge /> : null}
                    </View>
                    {exercise.type ? (
                      <Text variant="footnote" className="text-muted-foreground">
                        {exercise.type}
                      </Text>
                    ) : null}
                  </ListRow>
                ))}
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </Screen>
  );
}
