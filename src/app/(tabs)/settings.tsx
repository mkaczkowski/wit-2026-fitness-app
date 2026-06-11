import { useMutation, useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { ScrollView, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { Chevron, ListRow } from '@/components/ui/list-row';
import { Loading } from '@/components/ui/loading';
import { Screen } from '@/components/ui/screen';
import { SectionLabel } from '@/components/ui/section-label';
import { SegmentedControl, type SegmentedControlOption } from '@/components/ui/segmented-control';
import { Text } from '@/components/ui/text';
import { preferencesQueryKey, updatePreferences, usePreferences } from '@/data/preferences';
import { THEME_MODES, type ThemeMode, type Unit, UNITS } from '@/lib/units';

const UNIT_OPTIONS: readonly SegmentedControlOption<Unit>[] = UNITS.map((unit) => ({
  value: unit,
  label: unit,
}));

const THEME_LABELS: Record<ThemeMode, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

const THEME_OPTIONS: readonly SegmentedControlOption<ThemeMode>[] = THEME_MODES.map((mode) => ({
  value: mode,
  label: THEME_LABELS[mode],
}));

/** A settings row inside a {@link Card}: a label and a trailing control/value. */
function SettingRow({ label, trailing }: { label: string; trailing: React.ReactNode }) {
  return (
    <View className="min-h-[52px] flex-row items-center justify-between gap-3 px-4 py-3">
      <Text variant="body">{label}</Text>
      {trailing}
    </View>
  );
}

/**
 * Settings tab (M5): the 4th tab, grouping preferences into General (weight
 * unit), Appearance (theme override), Data (export placeholder), and About (app
 * version). Unit and theme are persisted via {@link usePreferences}; the chosen
 * unit applies to new sessions and the theme override is applied app-wide from
 * the tabs layout. Export is a non-functional placeholder this milestone.
 */
export default function SettingsScreen() {
  const queryClient = useQueryClient();
  // No `enabled` gate is needed here (unlike the tabs layout): this screen is a
  // tab, so it cannot mount until the migration gate in `_layout.tsx` has passed
  // and the `preferences` table exists.
  const { data: prefs, error } = usePreferences();

  const { mutate: savePreferences, error: saveError } = useMutation({
    mutationFn: updatePreferences,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: preferencesQueryKey }),
  });
  // Surface read/write failures explicitly (no-silent-failure rule).
  if (error) {
    throw error;
  }
  if (saveError) {
    throw saveError;
  }

  const version = Constants.expoConfig?.version ?? 'unknown';

  return (
    <Screen>
      <View style={{ flex: 1 }}>
        <View className="px-6 pb-3 pt-4">
          <Text variant="largeTitle">Settings</Text>
        </View>

        {prefs === undefined ? (
          <Loading />
        ) : (
          <ScrollView contentContainerClassName="gap-7 px-6 pb-8 pt-2">
            <View className="gap-3">
              <SectionLabel className="px-1">General</SectionLabel>
              <Card>
                <SettingRow
                  label="Units"
                  trailing={
                    <SegmentedControl
                      accessibilityLabel="Weight unit"
                      options={UNIT_OPTIONS}
                      value={prefs.unit}
                      onChange={(unit) => savePreferences({ unit })}
                    />
                  }
                />
              </Card>
            </View>

            <View className="gap-3">
              <SectionLabel className="px-1">Appearance</SectionLabel>
              <Card>
                <SettingRow
                  label="Theme"
                  trailing={
                    <SegmentedControl
                      accessibilityLabel="Theme"
                      options={THEME_OPTIONS}
                      value={prefs.themeMode}
                      onChange={(themeMode) => savePreferences({ themeMode })}
                    />
                  }
                />
              </Card>
            </View>

            <View className="gap-3">
              <SectionLabel className="px-1">Data</SectionLabel>
              <ListRow
                // Placeholder (M5): the export flow is a separate follow-up
                // ticket. The row is present and tappable but intentionally does
                // nothing yet. Kept accessible (a discoverable button) since there
                // is no child Text to expose to Maestro here.
                accessibilityLabel="Export workout data"
                onPress={() => {}}
                trailing={<Chevron />}
              >
                <Text variant="body">Export workout data</Text>
              </ListRow>
            </View>

            <View className="gap-3">
              <SectionLabel className="px-1">About</SectionLabel>
              <Card>
                <SettingRow
                  label="Version"
                  trailing={
                    <Text variant="body" className="text-muted-foreground">
                      {version}
                    </Text>
                  }
                />
              </Card>
            </View>
          </ScrollView>
        )}
      </View>
    </Screen>
  );
}
