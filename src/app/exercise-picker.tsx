import { router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { SearchEmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { ListRow } from '@/components/ui/list-row';
import { Loading } from '@/components/ui/loading';
import { Screen } from '@/components/ui/screen';
import { SectionLabel } from '@/components/ui/section-label';
import { Text } from '@/components/ui/text';
import { TextInput } from '@/components/ui/text-input';
import { useExercises } from '@/data/exercises';
import { addExercisesToSession, activeSessionQueryKey, useActiveSession } from '@/data/sessions';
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
 * Exercise picker (M2.3): reachable from the active-session screen, it lists the
 * catalog grouped by Cardio/Gym and lets the user select one or more exercises
 * to add to the active session. Exercises already on the session are shown as
 * added and cannot be re-selected. A root `Stack.Screen` (registered in
 * `_layout.tsx`) so `router.push('/exercise-picker')` works outside the tabs.
 * A search box (M2.3a) filters the rows by name, mirroring the exercise-list
 * search (`(tabs)/exercises.tsx`); selection is keyed by id, so it survives a
 * row being filtered out of view.
 */
export default function ExercisePickerScreen() {
  const queryClient = useQueryClient();
  const { data: session, isLoading: isSessionLoading } = useActiveSession();
  const { data: exercises, isLoading: isCatalogLoading, error } = useExercises();
  const [selected, setSelected] = useState<Set<number>>(() => new Set());
  const [query, setQuery] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  // Surface a catalog read failure explicitly rather than rendering the empty
  // state, which would otherwise look identical to an empty catalog (no-silent-
  // failure rule; mirrors `(tabs)/exercises.tsx` and the migration gate).
  if (error) {
    throw error;
  }

  const alreadyAdded = useMemo(
    () => new Set(session?.exerciseIds ?? []),
    [session],
  );

  const sections = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const catalog = exercises ?? [];
    const matched =
      normalized === ''
        ? catalog
        : catalog.filter((exercise) => exercise.name.toLowerCase().includes(normalized));
    return groupByCategory(matched);
  }, [exercises, query]);

  function toggle(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  async function handleAdd() {
    if (!session || selected.size === 0 || isAdding) {
      return;
    }
    setIsAdding(true);
    try {
      await addExercisesToSession(session.id, [...selected]);
      await queryClient.invalidateQueries({ queryKey: activeSessionQueryKey });
      router.back();
    } finally {
      // Re-enable on failure so the user can retry; a thrown error still
      // propagates through `finally` (not silenced).
      setIsAdding(false);
    }
  }

  const isLoading = isSessionLoading || isCatalogLoading;

  return (
    <Screen>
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
          <View className="px-6 pb-2 pt-4">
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
          {sections.length === 0 ? (
            <SearchEmptyState query={query} emptyTitle="No exercises yet." />
          ) : (
            <ScrollView contentContainerClassName="gap-7 px-6 pb-8 pt-2">
              {sections.map((section) => (
                <View key={section.category} className="gap-3">
                  <SectionLabel className="px-1">{section.category}</SectionLabel>
                  {section.exercises.map((exercise) => {
                    const added = alreadyAdded.has(exercise.id);
                    const checked = selected.has(exercise.id);
                    return (
                      <ListRow
                        key={exercise.id}
                        disabled={added}
                        onPress={() => toggle(exercise.id)}
                        className={
                          checked
                            ? 'border-2 border-secondary bg-secondary/10'
                            : 'border-2 border-transparent'
                        }
                        trailing={
                          added ? (
                            <Text variant="footnote" className="text-muted-foreground">
                              Added
                            </Text>
                          ) : checked ? (
                            <Icon name="checkmark.circle.fill" size={22} color="secondary" />
                          ) : (
                            <Icon name="circle" size={22} color="mutedForeground" weight="regular" />
                          )
                        }
                      >
                        <Text
                          variant="headline"
                          className={added ? 'text-muted-foreground' : 'text-foreground'}
                        >
                          {exercise.name}
                        </Text>
                      </ListRow>
                    );
                  })}
                </View>
              ))}
            </ScrollView>
          )}

          <View className="border-t border-border px-6 pb-2 pt-4">
            <Button
              size="lg"
              loading={isAdding}
              disabled={selected.size === 0}
              onPress={handleAdd}
            >
              <Text>{selected.size > 0 ? `Add ${selected.size}` : 'Add exercises'}</Text>
            </Button>
          </View>
        </View>
      )}
    </Screen>
  );
}
