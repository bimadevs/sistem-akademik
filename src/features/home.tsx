import { useQuery } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';

import { AndroidDownloadCard } from '@/components/academic/android-download-card';
import { AppCredit } from '@/components/academic/app-credit';
import { ApplePressable, Reveal, SkeletonBlock } from '@/components/academic/motion';
import { StoredProfileAvatar, StoredStudentAvatar } from '@/components/academic/student-avatar';
import { radii, useAppearance, useIsDark, usePalette } from '@/components/academic/theme';
import {
  AppIcon,
  Brand,
  Copy,
  IconButton,
  IdentityPanel,
  Message,
  Screen,
  Surface,
  type IconName,
} from '@/components/academic/ui';
import { type Faculty, type StaffProfile, type Statistics, type StudentPage } from '@/lib/api';
import { useSession } from '@/lib/session';

const gifDark = require('@/assets/images/academic-banner.gif');
const stillDark = require('@/assets/images/academic-banner-still.png');
const gifLight = require('@/assets/images/academic-banner-light.gif');
const stillLight = require('@/assets/images/academic-banner-light-still.png');

const appearanceMeta = {
  system: { icon: 'brightness-auto' as IconName, label: 'Tema otomatis mengikuti sistem. Ketuk untuk mode terang.' },
  light: { icon: 'light-mode' as IconName, label: 'Tema terang aktif. Ketuk untuk mode gelap.' },
  dark: { icon: 'dark-mode' as IconName, label: 'Tema gelap aktif. Ketuk untuk mengikuti sistem.' },
} as const;

type SecondaryShortcut = {
  label: string;
  caption: string;
  icon: IconName;
  href: Href;
  push?: boolean;
  miniBars?: boolean;
};

export function Home() {
  const palette = usePalette();
  const dark = useIsDark();
  const { mode, cycleMode } = useAppearance();
  const { api } = useSession();
  const { width, fontScale } = useWindowDimensions();
  const [reduced, setReduced] = useState(() =>
    Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : true,
  );
  const [badGif, setBadGif] = useState(false);

  const wide = width >= 600;
  const profile = useQuery({
    queryKey: ['profile'],
    enabled: !wide,
    queryFn: ({ signal }) => api<StaffProfile>('/profile', { signal }),
  });
  const stats = useQuery({
    queryKey: ['statistics'],
    queryFn: ({ signal }) => api<Statistics>('/students/statistics', { signal }),
  });
  const faculties = useQuery({
    queryKey: ['faculties'],
    queryFn: ({ signal }) => api<Faculty[]>('/faculties', { signal }),
  });
  const recent = useQuery({
    queryKey: ['students', 'recent-preview'],
    queryFn: ({ signal }) => api<StudentPage>('/students?page=1&sort=recent', { signal }),
  });

  useEffect(() => {
    let active = true;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const media = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
      media.addEventListener('change', onChange);
      return () => {
        active = false;
        media.removeEventListener('change', onChange);
      };
    }
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setReduced(value);
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  const showGif = !reduced && !badGif;
  const themeBtn = appearanceMeta[mode];
  const stackFeatured = width < 360 || fontScale > 1.3;
  const fourCols = width >= 600 && fontScale <= 1.25;
  const lightCardShadow = !dark
    ? {
        shadowColor: '#0F172A',
        shadowOpacity: 0.05,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 3 },
        elevation: 2,
      }
    : undefined;

  const totalStudents = stats.data?.total;
  const facultyCount = faculties.data?.length ?? stats.data?.byFaculty.length;
  const priaCount = stats.data?.byGender.find((g) => g.gender === 'PRIA')?.count ?? 0;
  const wanitaCount = stats.data?.byGender.find((g) => g.gender === 'WANITA')?.count ?? 0;
  const recentItems = recent.data?.items?.slice(0, 5) ?? [];
  const rankedFaculties = [...(stats.data?.byFaculty ?? [])]
    .sort((a, b) => b.count - a.count || a.faculty.name.localeCompare(b.faculty.name));

  const secondaryShortcuts: SecondaryShortcut[] = [
    {
      label: 'Fakultas',
      caption: facultyCount !== undefined ? `${facultyCount} unit` : 'Daftar unit',
      icon: 'account-balance',
      href: '/fakultas',
      push: true,
    },
    {
      label: 'Kartu Mahasiswa',
      caption: 'ID digital',
      icon: 'badge',
      href: '/kartu',
      push: true,
    },
    {
      label: 'Riwayat Pendataan',
      caption: 'Terbaru',
      icon: 'history',
      href: { pathname: '/mahasiswa', params: { sort: 'recent', facultyId: '' } },
    },
    {
      label: 'Statistik',
      caption: 'Distribusi data',
      icon: 'bar-chart',
      href: '/statistik',
      push: true,
      miniBars: true,
    },
  ];
  const secondaryRows = fourCols
    ? [secondaryShortcuts]
    : [secondaryShortcuts.slice(0, 2), secondaryShortcuts.slice(2, 4)];

  const openSearch = () => {
    router.navigate({
      pathname: '/mahasiswa',
      params: { sort: 'name', facultyId: '', focus: String(Date.now()) },
    });
  };

  return (
    <Screen tabInset>
      {/* Clean Apple Top Utility Bar */}
      <View style={styles.topBar}>
        <View style={{ flex: 1 }}>
          <Brand compact />
        </View>
        {!wide && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <IconButton
              name={themeBtn.icon}
              label={themeBtn.label}
              onPress={cycleMode}
              tone={mode === 'system' ? 'ink' : 'primary'}
            />
            <ApplePressable
              accessibilityRole="button"
              accessibilityLabel="Buka profil petugas"
              onPress={() => router.push('/profil')}
              scaleTo={0.92}
              contentStyle={styles.profileTouch}
            >
              <View
                style={[
                  styles.profileFrame,
                  { backgroundColor: palette.surface, borderColor: palette.divider },
                ]}
              >
                <StoredProfileAvatar profile={profile.data} size={36} thumbnail />
              </View>
            </ApplePressable>
          </View>
        )}
      </View>

      {/* Flagship Gallery Hero Stage */}
      <IdentityPanel
        artwork={dark ? (showGif ? gifDark : stillDark) : (showGif ? gifLight : stillLight)}
        animate={showGif}
        artworkKey={`${dark ? 'd' : 'l'}-${Number(showGif)}`}
        onArtworkError={() => setBadGif(true)}
        style={{ gap: 20, padding: 22 }}
      >
        <View accessibilityRole="header" style={{ gap: 6, maxWidth: 360 }}>
          <Copy kind={width / fontScale < 320 ? 'title' : 'hero'} tone="onPanel">
            Pendataan mahasiswa
          </Copy>
          <Copy kind="caption" tone="panelMuted">
            Arsip akademik Universitas Buddhi Dharma
          </Copy>
        </View>

        {/* Live Telemetry Strip inside Hero */}
        <View style={[styles.kpiStrip, width < 330 || fontScale > 1.35 ? { flexDirection: 'column' } : undefined]}>
          <View
            style={[
              styles.kpiTile,
              {
                flex: 1.05,
                backgroundColor: palette.panelElevated,
                borderColor: palette.panelBorder,
              },
            ]}
          >
            {stats.isPending ? (
              <SkeletonBlock height={28} width={48} inverse={dark} />
            ) : (
              <Copy kind="metricMd" tone="onPanel" style={{ fontVariant: ['tabular-nums'] }}>
                {totalStudents ?? '—'}
              </Copy>
            )}
            <Copy
              kind="fine"
              tone="panelMuted"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={{ fontSize: 11.5, lineHeight: 15 }}
            >
              Mahasiswa
            </Copy>
          </View>

          <View
            style={[
              styles.kpiTile,
              {
                flex: 0.85,
                backgroundColor: palette.panelElevated,
                borderColor: palette.panelBorder,
              },
            ]}
          >
            {faculties.isPending && stats.isPending ? (
              <SkeletonBlock height={28} width={36} inverse={dark} />
            ) : (
              <Copy kind="metricMd" tone="onPanel" style={{ fontVariant: ['tabular-nums'] }}>
                {facultyCount ?? '—'}
              </Copy>
            )}
            <Copy
              kind="fine"
              tone="panelMuted"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={{ fontSize: 11.5, lineHeight: 15 }}
            >
              Fakultas
            </Copy>
          </View>

          <View
            style={[
              styles.kpiTile,
              {
                flex: 1.15,
                backgroundColor: palette.panelElevated,
                borderColor: palette.panelBorder,
              },
            ]}
          >
            {stats.isPending ? (
              <SkeletonBlock height={28} width={56} inverse={dark} />
            ) : (
              <Copy
                kind="heading"
                tone="onPanel"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={{ fontVariant: ['tabular-nums'], minHeight: 32, paddingTop: 4 }}
              >
                {stats.data ? `${priaCount} / ${wanitaCount}` : '—'}
              </Copy>
            )}
            <Copy
              kind="fine"
              tone="panelMuted"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              style={{ fontSize: 11.5, lineHeight: 15 }}
            >
              Pria / Wanita
            </Copy>
          </View>
        </View>

        {/* Signature White Pill Search CTA */}
        <ApplePressable
          accessibilityRole="button"
          accessibilityLabel="Cari nama atau NIM"
          onPress={openSearch}
          scaleTo={0.97}
          contentStyle={[
            styles.heroSearch,
            {
              borderWidth: 1,
              borderColor: dark ? 'transparent' : palette.panelBorder,
              shadowColor: '#0F172A',
              shadowOpacity: dark ? 0 : 0.08,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 3 },
              elevation: dark ? 0 : 2,
            },
          ]}
        >
          <View style={styles.heroSearchIcon}>
            <AppIcon name="search" size={20} color="#1C2026" />
          </View>
          <Copy
            kind="label"
            style={{ flex: 1, color: '#1C2026' }}
            numberOfLines={1}
          >
            Cari nama atau NIM
          </Copy>
          <View style={styles.heroSearchBadge}>
            <AppIcon name="arrow-forward" size={18} color="#FFFFFF" />
          </View>
        </ApplePressable>
      </IdentityPanel>

      {/* Bento Grid Fitur Akademik */}
      <Reveal delay={40} style={{ gap: 12 }}>
        <Copy kind="heading">Fitur akademik</Copy>

        {/* Featured 2-Column Equal-Height Primary Bento Row */}
        <View style={{ flexDirection: stackFeatured ? 'column' : 'row', alignItems: 'stretch', gap: 12 }}>
          <ApplePressable
            accessibilityRole="button"
            accessibilityLabel="Data Mahasiswa"
            onPress={() =>
              router.navigate({ pathname: '/mahasiswa', params: { sort: 'name', facultyId: '' } })
            }
            scaleTo={0.96}
            style={{ flex: 1 }}
            contentStyle={[
              styles.featuredCard,
              { flex: 1, backgroundColor: palette.surface, borderColor: palette.divider },
              lightCardShadow,
            ]}
          >
            <View style={styles.featuredTop}>
              <View style={[styles.medallion, { backgroundColor: palette.primarySoft }]}>
                <AppIcon name="school" size={22} tone="primary" />
              </View>
              {totalStudents !== undefined && (
                <View style={[styles.countPill, { backgroundColor: palette.surfaceMuted }]}>
                  <Copy kind="fine" tone="ink" style={{ fontVariant: ['tabular-nums'], fontFamily: 'Inter_600SemiBold' }}>
                    {totalStudents} data
                  </Copy>
                </View>
              )}
            </View>
            <View style={{ gap: 3 }}>
              <Copy kind="bodyStrong">Data Mahasiswa</Copy>
              <Copy kind="caption" tone="secondary">
                Cari, tambah & koreksi
              </Copy>
            </View>
          </ApplePressable>

          <ApplePressable
            accessibilityRole="button"
            accessibilityLabel="Laporan"
            onPress={() => router.navigate('/laporan')}
            scaleTo={0.96}
            style={{ flex: 1 }}
            contentStyle={[
              styles.featuredCard,
              {
                flex: 1,
                backgroundColor: palette.panelSubtle,
                borderColor: dark ? 'rgba(41,151,255,0.22)' : '#C8DCF6',
              },
              lightCardShadow,
            ]}
          >
            <View style={styles.featuredTop}>
              <View
                style={[
                  styles.medallion,
                  { backgroundColor: dark ? 'rgba(41,151,255,0.20)' : '#D6E7FA' },
                ]}
              >
                <AppIcon name="description" size={22} tone="panelAction" />
              </View>
              <View
                style={[
                  styles.countPill,
                  {
                    backgroundColor: palette.panelElevated,
                    borderWidth: 1,
                    borderColor: palette.panelBorder,
                  },
                ]}
              >
                <Copy kind="fine" tone="onPanel" style={{ fontFamily: 'Inter_600SemiBold' }}>
                  PDF A4
                </Copy>
              </View>
            </View>
            <View style={{ gap: 3 }}>
              <Copy kind="bodyStrong" tone="onPanel">
                Laporan
              </Copy>
              <Copy kind="caption" tone="panelMuted">
                Pratinjau & cetak
              </Copy>
            </View>
          </ApplePressable>
        </View>

        {/* Secondary Equal-Height Bento Rows */}
        <View style={{ gap: 12 }}>
          {secondaryRows.map((row, rowIndex) => (
            <View
              key={rowIndex}
              style={{ flexDirection: 'row', alignItems: 'stretch', gap: 12 }}
            >
              {row.map((item) => (
                <ApplePressable
                  key={item.label}
                  accessibilityRole="button"
                  accessibilityLabel={item.label}
                  onPress={() => (item.push ? router.push(item.href) : router.navigate(item.href))}
                  scaleTo={0.95}
                  style={{ flex: 1 }}
                  contentStyle={[
                    styles.secondaryCard,
                    { flex: 1, backgroundColor: palette.surface, borderColor: palette.divider },
                    lightCardShadow,
                  ]}
                >
                  <View style={styles.secondaryTop}>
                    <View style={[styles.smallMedallion, { backgroundColor: palette.surfaceMuted }]}>
                      <AppIcon name={item.icon} size={20} tone="primary" />
                    </View>
                    {item.miniBars && (
                      <View accessible={false} style={styles.miniBars}>
                        <View style={[styles.miniBar, { height: 10, backgroundColor: palette.divider }]} />
                        <View style={[styles.miniBar, { height: 16, backgroundColor: palette.primary }]} />
                        <View style={[styles.miniBar, { height: 12, backgroundColor: palette.ink }]} />
                      </View>
                    )}
                  </View>
                  <View style={{ gap: 2 }}>
                    <Copy kind="label">{item.label}</Copy>
                    <Copy kind="fine" tone="secondary">
                      {item.caption}
                    </Copy>
                  </View>
                </ApplePressable>
              ))}
            </View>
          ))}
        </View>
      </Reveal>

      {/* Horizontal Student Activity Reel — Baru Dicatat */}
      <Reveal delay={80} style={{ gap: 12 }}>
        <View style={styles.sectionHeader}>
          <Copy kind="heading" style={{ flex: 1 }}>
            Baru dicatat
          </Copy>
          <ApplePressable
            accessibilityRole="button"
            accessibilityLabel="Lihat semua riwayat pendataan"
            onPress={() =>
              router.navigate({ pathname: '/mahasiswa', params: { sort: 'recent', facultyId: '' } })
            }
            scaleTo={0.95}
            contentStyle={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 4 }}
          >
            <Copy kind="captionStrong" tone="primary">
              Lihat semua
            </Copy>
          </ApplePressable>
        </View>

        {recent.isPending ? (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {[0, 1].map((idx) => (
              <Surface key={idx} style={{ width: 224, gap: 12, padding: 14 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <SkeletonBlock width={44} height={44} radius={22} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <SkeletonBlock height={14} width="85%" />
                    <SkeletonBlock height={12} width="60%" />
                  </View>
                </View>
                <SkeletonBlock height={12} width="70%" />
              </Surface>
            ))}
          </View>
        ) : recent.isError ? (
          <Message text="Riwayat terbaru belum dapat dimuat." />
        ) : recentItems.length === 0 ? (
          <Surface variant="subtle" style={{ padding: 16, gap: 4 }}>
            <Copy kind="label">Belum ada mahasiswa tercatat</Copy>
            <Copy kind="caption" tone="secondary">
              Tambahkan mahasiswa pertama melalui menu Data Mahasiswa.
            </Copy>
          </Surface>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingRight: 4 }}
          >
            {recentItems.map((student) => (
              <ApplePressable
                key={student.id}
                accessibilityRole="button"
                accessibilityLabel={`${student.name}, NIM ${student.nim}, ${student.faculty.name}`}
                onPress={() =>
                  router.push({ pathname: '/mahasiswa/[id]', params: { id: student.id } })
                }
                scaleTo={0.96}
                contentStyle={[
                  styles.recentCard,
                  { backgroundColor: palette.surface, borderColor: palette.divider },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <StoredStudentAvatar student={student} size={44} thumbnail />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Copy kind="label" numberOfLines={1}>
                      {student.name}
                    </Copy>
                    <Copy
                      kind="fine"
                      tone="secondary"
                      style={{ fontVariant: ['tabular-nums'] }}
                      numberOfLines={1}
                    >
                      {student.nim}
                    </Copy>
                  </View>
                </View>
                <View style={styles.recentFooter}>
                  <Copy kind="fine" tone="secondary" numberOfLines={1} style={{ flex: 1 }}>
                    {student.faculty.name}
                  </Copy>
                  <AppIcon name="chevron-right" size={18} tone="secondary" />
                </View>
              </ApplePressable>
            ))}
          </ScrollView>
        )}
      </Reveal>

      {/* Interactive Faculty Distribution Stacked Bar Card */}
      {rankedFaculties.length > 0 && (totalStudents ?? 0) > 0 && (
        <Reveal delay={120}>
          <Surface style={{ gap: 14 }}>
            <View style={styles.sectionHeader}>
              <Copy kind="heading" style={{ flex: 1 }}>
                Distribusi fakultas
              </Copy>
              <ApplePressable
                accessibilityRole="button"
                accessibilityLabel="Buka halaman statistik"
                onPress={() => router.push('/statistik')}
                scaleTo={0.95}
                contentStyle={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 4 }}
              >
                <Copy kind="captionStrong" tone="primary">
                  Statistik
                </Copy>
              </ApplePressable>
            </View>

            <View
              accessible={false}
              style={[styles.stackedBar, { backgroundColor: palette.surfaceMuted }]}
            >
              {rankedFaculties.map((entry, idx) => {
                if (!entry.count || !totalStudents) return null;
                return (
                  <View
                    key={entry.faculty.id}
                    style={{
                      flex: entry.count,
                      backgroundColor: palette.chart[idx % palette.chart.length],
                    }}
                  />
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {rankedFaculties.slice(0, 6).map((entry, idx) => (
                <ApplePressable
                  key={entry.faculty.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${entry.faculty.name}, ${entry.count} mahasiswa`}
                  onPress={() =>
                    router.navigate({
                      pathname: '/mahasiswa',
                      params: { facultyId: entry.faculty.id, sort: 'name' },
                    })
                  }
                  scaleTo={0.95}
                  contentStyle={[
                    styles.legendChip,
                    { backgroundColor: palette.surfaceSubtle, borderColor: palette.divider },
                  ]}
                >
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: palette.chart[idx % palette.chart.length],
                    }}
                  />
                  <Copy kind="fine" numberOfLines={1} style={{ maxWidth: 160 }}>
                    {entry.faculty.name}
                  </Copy>
                  <Copy
                    kind="fine"
                    tone="secondary"
                    style={{ fontVariant: ['tabular-nums'], fontFamily: 'Inter_600SemiBold' }}
                  >
                    {entry.count}
                  </Copy>
                </ApplePressable>
              ))}
            </View>
          </Surface>
        </Reveal>
      )}

      <AndroidDownloadCard compact />
      <AppCredit />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    gap: 10,
  },
  profileTouch: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
  },
  profileFrame: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiStrip: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  kpiTile: {
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 10,
    gap: 2,
    justifyContent: 'space-between',
  },
  heroSearch: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: '#FFFFFF',
  },
  heroSearchIcon: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroSearchBadge: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    backgroundColor: '#0066CC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 16,
    gap: 18,
    minHeight: 142,
    justifyContent: 'space-between',
  },
  featuredTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  medallion: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPill: {
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  secondaryCard: {
    minHeight: 118,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 16,
    gap: 14,
    justifyContent: 'space-between',
  },
  secondaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  smallMedallion: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 18,
  },
  miniBar: {
    width: 4,
    borderRadius: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  recentCard: {
    width: 224,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  recentFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stackedBar: {
    height: 10,
    borderRadius: radii.pill,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
  },
  legendChip: {
    minHeight: 48,
    borderRadius: radii.pill,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
