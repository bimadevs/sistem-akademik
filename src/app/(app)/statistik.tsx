import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { PageTitle } from '@/components/academic/page-title';
import { ApplePressable, Reveal } from '@/components/academic/motion';
import { radii, usePalette } from '@/components/academic/theme';
import {
  AppIcon,
  Button,
  Copy,
  Heading,
  IdentityPanel,
  Loading,
  Message,
  Screen,
  Surface,
  WebRefreshButton,
} from '@/components/academic/ui';
import { describe, genderLabel, type Statistics } from '@/lib/api';
import { useSession } from '@/lib/session';

export default function StatisticsScreen() {
  const { api } = useSession();
  const palette = usePalette();
  const result = useQuery({
    queryKey: ['statistics'],
    queryFn: ({ signal }) => api<Statistics>('/students/statistics', { signal }),
  });

  const data = result.data;
  const total = data?.total ?? 0;
  const rankedFaculties = [...(data?.byFaculty ?? [])].sort(
    (a, b) => b.count - a.count || a.faculty.name.localeCompare(b.faculty.name),
  );
  const pria = data?.byGender.find((g) => g.gender === 'PRIA')?.count ?? 0;
  const wanita = data?.byGender.find((g) => g.gender === 'WANITA')?.count ?? 0;
  const priaPct = total ? Math.round((pria / total) * 100) : 0;
  const wanitaPct = total ? 100 - priaPct : 0;

  return (
    <Screen>
      <PageTitle title="Statistik" />
      <Heading
        back
        subtitle="Ringkasan demografi dan sebaran fakultas"
        action={
          <WebRefreshButton
            busy={result.isFetching}
            label="Muat ulang statistik"
            onPress={() => void result.refetch()}
          />
        }
      >
        Statistik
      </Heading>

      {result.isPending ? (
        <Loading />
      ) : result.isError ? (
        <Message
          text={describe(result.error)}
          error
          action={
            <Button
              label="Coba lagi"
              variant="outline"
              onPress={() => void result.refetch()}
            />
          }
        />
      ) : (
        <>
          {/* Obsidian Hero Analytics Stage */}
          <IdentityPanel style={{ gap: 20 }}>
            <View style={{ gap: 4 }}>
              <Copy
                kind="metric"
                tone="onPanel"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {total}
              </Copy>
              <Copy kind="body" tone="panelMuted">
                mahasiswa tercatat
              </Copy>
            </View>

            <View style={styles.heroSubRow}>
              <View
                style={[
                  styles.heroSubTile,
                  {
                    backgroundColor: palette.panelElevated,
                    borderColor: palette.panelBorder,
                  },
                ]}
              >
                <Copy
                  kind="heading"
                  tone="onPanel"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {rankedFaculties.length}
                </Copy>
                <Copy kind="fine" tone="panelMuted">
                  Fakultas aktif
                </Copy>
              </View>
              <View
                style={[
                  styles.heroSubTile,
                  {
                    backgroundColor: palette.panelElevated,
                    borderColor: palette.panelBorder,
                  },
                ]}
              >
                <Copy
                  kind="heading"
                  tone="onPanel"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {total ? `${priaPct}% / ${wanitaPct}%` : '—'}
                </Copy>
                <Copy kind="fine" tone="panelMuted">
                  Rasio Pria / Wanita
                </Copy>
              </View>
            </View>
          </IdentityPanel>

          {total === 0 && <Message text="Belum ada data mahasiswa." />}

          {/* Apple Health-Inspired Gender Breakdown */}
          <Reveal delay={50}>
            <Surface style={{ gap: 16 }}>
              <Copy kind="heading">Menurut jenis kelamin</Copy>

              <View
                accessible={false}
                style={[styles.ratioTrack, { backgroundColor: palette.surfaceMuted }]}
              >
                {total > 0 && (
                  <>
                    <View style={{ flex: Math.max(pria, 0), backgroundColor: palette.primary }} />
                    <View style={{ flex: Math.max(wanita, 0), backgroundColor: palette.ink }} />
                  </>
                )}
              </View>

              <View style={{ flexDirection: 'row', gap: 12 }}>
                {(data?.byGender ?? []).map(({ gender, count }) => {
                  const pct = total ? Math.round((count / total) * 100) : 0;
                  const swatch = gender === 'PRIA' ? palette.primary : palette.ink;
                  return (
                    <View
                      key={gender}
                      style={[
                        styles.genderCard,
                        {
                          backgroundColor: palette.surfaceSubtle,
                          borderColor: palette.divider,
                        },
                      ]}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <View
                          style={{
                            width: 10,
                            height: 10,
                            borderRadius: 5,
                            backgroundColor: swatch,
                          }}
                        />
                        <Copy kind="captionStrong" tone="secondary">
                          {genderLabel(gender)}
                        </Copy>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                        <Copy
                          kind="metricMd"
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {count}
                        </Copy>
                        <Copy
                          kind="captionStrong"
                          tone="secondary"
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {pct}%
                        </Copy>
                      </View>
                    </View>
                  );
                })}
              </View>
            </Surface>
          </Reveal>

          {/* Interactive Faculty Distribution */}
          <Reveal delay={100}>
            <Surface style={{ gap: 16 }}>
              <View style={{ gap: 4 }}>
                <Copy kind="heading">Menurut fakultas</Copy>
                <Copy kind="caption" tone="secondary">
                  Ketuk fakultas untuk membuka daftar mahasiswanya.
                </Copy>
              </View>

              {rankedFaculties.length > 0 && total > 0 && (
                <View
                  accessible={false}
                  style={[styles.ratioTrack, { backgroundColor: palette.surfaceMuted }]}
                >
                  {rankedFaculties.map(({ faculty, count }, idx) =>
                    count > 0 ? (
                      <View
                        key={faculty.id}
                        style={{
                          flex: count,
                          backgroundColor: palette.chart[idx % palette.chart.length],
                        }}
                      />
                    ) : null,
                  )}
                </View>
              )}

              <View style={{ gap: 4 }}>
                {rankedFaculties.map(({ faculty, count }, idx) => {
                  const fraction = total ? count / total : 0;
                  const pct = total ? Math.round(fraction * 100) : 0;
                  const color = palette.chart[idx % palette.chart.length];
                  return (
                    <ApplePressable
                      key={faculty.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${faculty.name}, ${count} mahasiswa, ${pct} persen. Buka daftar mahasiswa.`}
                      onPress={() =>
                        router.navigate({
                          pathname: '/mahasiswa',
                          params: { facultyId: faculty.id, sort: 'name' },
                        })
                      }
                      scaleTo={0.97}
                      contentStyle={[
                        styles.facultyRow,
                        {
                          borderBottomWidth: idx < rankedFaculties.length - 1 ? 1 : 0,
                          borderBottomColor: palette.divider,
                        },
                      ]}
                    >
                      <View style={{ flex: 1, gap: 8 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                          <View
                            style={{
                              width: 10,
                              height: 10,
                              borderRadius: 5,
                              backgroundColor: color,
                            }}
                          />
                          <Copy kind="label" style={{ flex: 1 }}>
                            {faculty.name}
                          </Copy>
                          <Copy
                            kind="label"
                            style={{ fontVariant: ['tabular-nums'] }}
                          >
                            {count}
                          </Copy>
                          <Copy
                            kind="caption"
                            tone="secondary"
                            style={{ fontVariant: ['tabular-nums'], minWidth: 38, textAlign: 'right' }}
                          >
                            {pct}%
                          </Copy>
                        </View>
                        <View
                          accessible={false}
                          style={[styles.barTrack, { backgroundColor: palette.surfaceMuted }]}
                        >
                          <View
                            style={{
                              width: `${fraction * 100}%`,
                              height: 6,
                              borderRadius: 3,
                              backgroundColor: color,
                            }}
                          />
                        </View>
                      </View>
                      <AppIcon name="chevron-right" size={20} tone="secondary" />
                    </ApplePressable>
                  );
                })}
              </View>
            </Surface>
          </Reveal>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroSubRow: {
    flexDirection: 'row',
    gap: 10,
  },
  heroSubTile: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 2,
  },
  ratioTrack: {
    height: 12,
    borderRadius: radii.pill,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
  },
  genderCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  facultyRow: {
    minHeight: 64,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
});
