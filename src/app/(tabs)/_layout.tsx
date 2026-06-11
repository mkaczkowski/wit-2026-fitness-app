import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { router, useRootNavigationState } from 'expo-router';
import { NativeTabs } from 'expo-router/unstable-native-tabs';
import { useEffect, useRef, useState } from 'react';

import { Loading } from '@/components/ui/loading';
import { db } from '@/data/db';
import { usePreferences } from '@/data/preferences';
import { useActiveSession } from '@/data/sessions';
import { THEME } from '@/lib/theme';
import { DEFAULT_THEME_MODE } from '@/lib/units';
import { useApplyThemeOverride } from '@/lib/use-apply-theme-override';
import migrations from '@/db/migrations/migrations';
import { seedExercises } from '@/db/seed';

type SeedState = 'pending' | 'done' | Error;

export default function TabsLayout() {
  const { success, error } = useMigrations(db, migrations);
  const [seedState, setSeedState] = useState<SeedState>('pending');
  // Resume an in-progress session on cold start (M2.6): once migrations + seed
  // are ready and the active-session read has resolved, push the user straight
  // into the active workout if one survived a previous run. Shares the cached
  // `useActiveSession` query with the Home/Session screens (no extra DB read).
  // Gated on `success` so the read does not run before migrations create the
  // `sessions` table on first launch.
  const {
    data: activeSession,
    isSuccess: activeSessionResolved,
    error: activeSessionError,
  } = useActiveSession({ enabled: success });
  // Apply the persisted theme override (M5). Gated on `success` (the
  // `preferences` table exists only after migrations) and owned here, not the
  // root layout, so migrations stay called from exactly one place. The override
  // (`Appearance.setColorScheme`) is process-global, so it also themes the root
  // Stack screens (`/session`, `/detail`, …) on the invariant that they are only
  // reached by pushing from within the already-mounted tabs (initial route is
  // `(tabs)`); a future deep link straight to a non-tab route must re-apply it.
  const { data: preferences } = usePreferences({ enabled: success });
  useApplyThemeOverride(preferences?.themeMode ?? DEFAULT_THEME_MODE);

  // Gate the push until the root navigator is mounted, or expo-router warns and
  // drops a navigation issued before mounting.
  const rootNavigationState = useRootNavigationState();
  // One-shot per app launch: never yank the user back into the session after
  // they have closed it (or after they finish one and start browsing).
  const didResumeRef = useRef(false);

  // Seed the exercise catalog once migrations have applied. seedExercises is
  // idempotent, so a re-run after a fast refresh is a no-op.
  useEffect(() => {
    if (!success) {
      return;
    }
    let cancelled = false;
    seedExercises()
      .then(() => {
        if (!cancelled) {
          setSeedState('done');
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setSeedState(err instanceof Error ? err : new Error(String(err)));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [success]);

  // Auto-resume the active session once everything needed is ready: migrations
  // applied, catalog seeded, the active-session read resolved, and the root
  // navigator mounted. Fires at most once (`didResumeRef`) so closing the
  // session screen returns the user to the tabs instead of re-pushing it.
  const ready =
    success &&
    seedState === 'done' &&
    activeSessionResolved &&
    rootNavigationState?.key !== undefined;
  useEffect(() => {
    // `activeSession` is read from the closure of the render where `ready` first
    // flips true; `ready` includes `activeSessionResolved`, so it is the settled
    // value (a session or null), never an in-flight undefined. Hence `[ready]`
    // is the only dependency.
    if (!ready || didResumeRef.current) {
      return;
    }
    didResumeRef.current = true;
    if (activeSession) {
      router.push('/session');
    }
  }, [ready, activeSession]);

  // Surface migration, seed, and active-session read failures explicitly rather
  // than rendering a broken app (e.g. a corrupt session row would otherwise
  // leave the user silently stuck on the tabs with no resume).
  if (error) {
    throw error;
  }
  if (seedState instanceof Error) {
    throw seedState;
  }
  if (activeSessionError) {
    throw activeSessionError;
  }

  // Gate: block the tabs until migrations have applied and the catalog is seeded.
  if (!success || seedState !== 'done') {
    return <Loading />;
  }

  return (
    <NativeTabs tintColor={THEME.light.primary}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="exercises">
        <NativeTabs.Trigger.Icon sf={{ default: 'list.bullet', selected: 'list.bullet' }} />
        <NativeTabs.Trigger.Label>Exercises</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="history">
        <NativeTabs.Trigger.Icon sf={{ default: 'clock', selected: 'clock.fill' }} />
        <NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon sf={{ default: 'gearshape', selected: 'gearshape.fill' }} />
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
