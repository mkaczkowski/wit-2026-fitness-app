import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { EmptyState } from '@/components/ui/empty-state';
import { HeaderButton } from '@/components/ui/header-button';
import { Loading } from '@/components/ui/loading';
import { Screen } from '@/components/ui/screen';
import { SectionLabel } from '@/components/ui/section-label';
import { Text } from '@/components/ui/text';
import { useExercise } from '@/data/exercises';
import { parseRouteId } from '@/lib/route-params';

/**
 * Exercise detail screen. Reached from the exercise list with an `id` route
 * param; renders the exercise's name, category, type, and instructions. The
 * native Stack header provides back navigation to the list.
 */
export default function DetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data: exercise, isLoading } = useExercise(parseRouteId(id));

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: exercise?.name ?? 'Exercise',
          // Offered only once loaded so a valid id always reaches the edit form.
          headerRight:
            exercise !== undefined
              ? () => (
                  <HeaderButton
                    label="Edit"
                    accessibilityLabel="Edit exercise"
                    onPress={() =>
                      router.push({
                        pathname: '/edit-exercise',
                        params: { id: String(exercise.id) },
                      })
                    }
                  />
                )
              : undefined,
        }}
      />
      {isLoading ? (
        <Loading />
      ) : exercise === undefined ? (
        <EmptyState title="Exercise not found" icon="questionmark.circle" muted />
      ) : (
        <ScrollView contentContainerClassName="gap-8 px-6 py-6">
          <Text variant="largeTitle">{exercise.name}</Text>

          <View className="gap-2">
            <SectionLabel>Category</SectionLabel>
            <Text variant="body">{exercise.category}</Text>
          </View>

          <View className="gap-2">
            <SectionLabel>Type</SectionLabel>
            {exercise.type !== '' ? (
              <View className="self-start rounded-full bg-accent px-3 py-1.5">
                <Text variant="callout" className="text-accent-foreground">
                  {exercise.type}
                </Text>
              </View>
            ) : (
              <Text variant="body" className="text-muted-foreground">
                None
              </Text>
            )}
          </View>

          <View className="gap-2">
            <SectionLabel>Instructions</SectionLabel>
            <Text variant="body" className="leading-7 text-foreground">
              {exercise.instructions !== '' ? exercise.instructions : 'No instructions yet.'}
            </Text>
          </View>
        </ScrollView>
      )}
    </Screen>
  );
}
