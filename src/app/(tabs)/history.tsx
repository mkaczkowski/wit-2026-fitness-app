import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';

import { EmptyState } from '@/components/ui/empty-state';
import { Icon } from '@/components/ui/icon';
import { Chevron, ListRow } from '@/components/ui/list-row';
import { Loading } from '@/components/ui/loading';
import { Screen } from '@/components/ui/screen';
import { SectionLabel } from '@/components/ui/section-label';
import { Text } from '@/components/ui/text';
import { type ParsedSession, useCompletedSessions } from '@/data/sessions';
import { formatVolume } from '@/lib/units';

/** A run of completed sessions sharing one calendar day, in newest-first order. */
type DaySection = { key: string; label: string; sessions: CompletedSession[] };

/** A completed session: one whose summary is present (narrowed from ParsedSession). */
type CompletedSession = ParsedSession & { summary: NonNullable<ParsedSession['summary']> };

/**
 * Local calendar-day key (`YYYY-MM-DD`) for grouping. Deliberately uses the
 * device-local day (not a UTC-day axis): a workout finished at 11pm local must
 * read as "Today" in the user's frame, so both the session instant and `now`
 * are read with the same local getters. This is unlike the calendar-stats axis
 * in Stack Deviations (which normalizes to UTC for cross-day math); here local
 * grouping is the user-correct behavior and is internally consistent.
 */
function localDayKey(date: Date): string {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Section overline: `Today` / `Yesterday` / `Mon, Jun 3` relative to `now`. */
function dayLabel(date: Date, now: Date): string {
  const todayKey = localDayKey(now);
  if (localDayKey(date) === todayKey) {
    return 'Today';
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (localDayKey(date) === localDayKey(yesterday)) {
    return 'Yesterday';
  }
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

/** Time-of-day label for a session row in the device locale, e.g. `2:30 PM`. */
function timeLabel(date: Date): string {
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(date);
}

/**
 * Group completed sessions into day sections, newest-first. Both ordering and
 * grouping key off `summary.completedAt` (a clean ISO instant) rather than
 * `session.date`: the query orders by `session.date` (start time, a SQLite
 * `current_timestamp` string whose parsing is engine-dependent on Hermes), so a
 * session that starts before midnight and finishes after it would otherwise land
 * in the wrong day section. Sorting by `completedAt` here makes ordering and the
 * day key consistent, so each new day opens exactly one contiguous section.
 */
function groupByDay(sessions: CompletedSession[], now: Date): DaySection[] {
  const ordered = [...sessions].sort(
    (a, b) =>
      new Date(b.summary.completedAt).getTime() - new Date(a.summary.completedAt).getTime(),
  );
  const sections: DaySection[] = [];
  let current: DaySection | null = null;
  for (const session of ordered) {
    const completedAt = new Date(session.summary.completedAt);
    const key = localDayKey(completedAt);
    if (current === null || current.key !== key) {
      current = { key, label: dayLabel(completedAt, now), sessions: [] };
      sections.push(current);
    }
    current.sessions.push(session);
  }
  return sections;
}

/** One completed-session row: time, exercise/set counts, and total volume. */
function SessionRow({ session }: { session: CompletedSession }) {
  const { summary } = session;
  const completedAt = new Date(summary.completedAt);
  const exerciseLabel = `${summary.exerciseCount} ${summary.exerciseCount === 1 ? 'exercise' : 'exercises'}`;
  const setLabel = `${summary.setCount} ${summary.setCount === 1 ? 'set' : 'sets'}`;
  return (
    <ListRow
      // accessible={false} so Maestro can see the row's child Text nodes (a
      // Pressable otherwise collapses its children in the a11y tree).
      accessible={false}
      onPress={() =>
        router.push({ pathname: '/session-detail', params: { id: String(session.id) } })
      }
      trailing={<Chevron />}
    >
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-accent">
          <Icon name="figure.strengthtraining.traditional" size={18} color="foreground" />
        </View>
        <View className="flex-1 gap-0.5">
          <Text variant="headline">Workout</Text>
          <Text variant="footnote" className="text-muted-foreground">
            {timeLabel(completedAt)} · {exerciseLabel} · {setLabel} ·{' '}
            {formatVolume(summary.totalVolume, session.unit)}
          </Text>
        </View>
      </View>
    </ListRow>
  );
}

/**
 * History list screen (US-3, M3.1): completed sessions newest-first, grouped into
 * day sections, each row showing the workout's time, exercise/set counts, and
 * total volume. A tab screen (registered in `(tabs)/_layout.tsx`).
 *
 * Rows navigate to the read-only session detail route (M3.2) with `session.id`.
 * When no session has been completed the screen shows the `EmptyState` (M3.3).
 */
export default function HistoryScreen() {
  const { data: sessions, isLoading, error } = useCompletedSessions();

  // Surface a read failure explicitly rather than rendering the empty state,
  // which would silently hide a corrupt DB / failed read (mirrors the exercises
  // screen and the migration gate; no-silent-failure rule).
  if (error) {
    throw error;
  }

  const sections = useMemo(() => {
    // A completed session always has a summary; narrow defensively in case a
    // future query path returns active sessions here.
    const completed = (sessions ?? []).filter(
      (session): session is CompletedSession => session.summary !== null,
    );
    // `now` is captured when the session data loads (not per render). Today/
    // Yesterday labels can lag if the screen is left open across midnight until
    // the next refetch; acceptable for a history list.
    return groupByDay(completed, new Date());
  }, [sessions]);

  return (
    <Screen>
      <View style={{ flex: 1 }}>
        <View className="px-6 pb-3 pt-4">
          <Text variant="largeTitle">History</Text>
        </View>

        {isLoading || sessions === undefined ? (
          <Loading />
        ) : sections.length === 0 ? (
          <EmptyState
            title="No workouts yet"
            hint="Finish a workout and it’ll show up here."
            icon="clock.arrow.circlepath"
          />
        ) : (
          <ScrollView contentContainerClassName="gap-7 px-6 pb-8 pt-2">
            {sections.map((section) => (
              <View key={section.key} className="gap-3">
                <SectionLabel className="px-1">{section.label}</SectionLabel>
                {section.sessions.map((session) => (
                  <SessionRow key={session.id} session={session} />
                ))}
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </Screen>
  );
}
