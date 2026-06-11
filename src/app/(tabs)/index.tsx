import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Screen } from '@/components/ui/screen';
import { Text } from '@/components/ui/text';
import { activeSessionQueryKey, startOrResumeSession, useActiveSession } from '@/data/sessions';

export default function HomeScreen() {
  const queryClient = useQueryClient();
  const { data: activeSession } = useActiveSession();
  const [isStarting, setIsStarting] = useState(false);

  async function handleStart() {
    if (isStarting) {
      return;
    }
    setIsStarting(true);
    try {
      await startOrResumeSession();
      await queryClient.invalidateQueries({ queryKey: activeSessionQueryKey });
      router.push('/session');
    } finally {
      // Always re-enable: HomeScreen stays mounted under the pushed session
      // screen, so a stuck `true` would freeze the button on return. A thrown
      // error still propagates through `finally` (not silenced).
      setIsStarting(false);
    }
  }

  const isResuming = activeSession != null;

  return (
    <Screen>
      <View className="flex-1 justify-between px-6 pb-10 pt-6">
        <View className="flex-1 items-center justify-center gap-5">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-primary">
            <Icon name="figure.strengthtraining.traditional" size={40} color="primaryForeground" />
          </View>
          <View className="items-center gap-2">
            <Text variant="largeTitle" className="text-center">
              WIT Fitness
            </Text>
            <Text variant="callout" className="text-center text-muted-foreground">
              Log your training. Build the habit.
            </Text>
          </View>
        </View>

        <View className="gap-3">
          {isResuming ? (
            <Text variant="footnote" className="text-center text-muted-foreground">
              You have a workout in progress.
            </Text>
          ) : null}
          <Button size="lg" loading={isStarting} onPress={handleStart}>
            <Icon name={isResuming ? 'arrow.clockwise' : 'plus'} size={18} color="primaryForeground" />
            <Text>{isResuming ? 'Resume workout' : 'Start workout'}</Text>
          </Button>
        </View>
      </View>
    </Screen>
  );
}
