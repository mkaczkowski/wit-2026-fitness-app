import { View } from 'react-native';

import { Card } from '@/components/ui/card';
import { SectionLabel } from '@/components/ui/section-label';
import { Text } from '@/components/ui/text';
import type { SessionSummary } from '@/data/sessions';
import { type ExerciseGroup, setChipLabel } from '@/lib/session-groups';
import { formatVolume, type Unit } from '@/lib/units';

/** Format a whole-second total as `mm:ss` (or `h:mm:ss` past an hour). */
function formatClock(totalSeconds: number): string {
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  const mm = minutes.toString().padStart(2, '0');
  const ss = seconds.toString().padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** One labelled metric cell; numbers use tabular figures so they align. */
function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 items-center gap-1">
      <Text
        variant="title"
        style={{ fontVariant: ['tabular-nums'] }}
        className="text-foreground"
      >
        {value}
      </Text>
      <SectionLabel>{label}</SectionLabel>
    </View>
  );
}

/**
 * The session metrics card (Cardio time, exercises, sets, total volume) as a 2×2
 * grid on an elevated surface. Shared by the finish summary (M2.7) and the
 * read-only session detail (M3.2). The "Cardio" metric is `totalDurationSec`
 * (Cardio-only), so a pure-Gym session reads 00:00 there; there is no persisted
 * wall-clock duration.
 */
export function SummaryMetrics({ summary, unit }: { summary: SessionSummary; unit: Unit }) {
  return (
    <Card className="gap-6 px-5 py-6">
      <View className="flex-row">
        <Metric label="Cardio" value={formatClock(summary.totalDurationSec)} />
        <Metric label="Exercises" value={`${summary.exerciseCount}`} />
      </View>
      <View className="flex-row">
        <Metric label="Sets" value={`${summary.setCount}`} />
        <Metric label="Volume" value={formatVolume(summary.totalVolume, unit)} />
      </View>
    </Card>
  );
}

/**
 * The per-exercise set breakdown: each exercise name followed by its logged sets
 * as chips. Shared by the finish summary (M2.7) and the read-only session detail
 * (M3.2). Callers pass groups already filtered to those with logged sets and own
 * the empty-state copy for a session with no sets.
 */
export function ExerciseSetGroups({ groups, unit }: { groups: ExerciseGroup[]; unit: Unit }) {
  return (
    <>
      {groups.map((group) => (
        <View key={group.exerciseId} className="gap-3">
          <Text variant="headline">{group.name}</Text>
          <View className="flex-row flex-wrap gap-2">
            {group.sets.map((set) => (
              <View key={set.order} className="rounded-md bg-accent px-3 py-2">
                <Text variant="footnote" className="text-accent-foreground">
                  {setChipLabel(set, unit)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </>
  );
}
