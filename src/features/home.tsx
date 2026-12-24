import { router, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Pressable, View, useWindowDimensions } from 'react-native';

import { AppCredit } from '@/components/academic/app-credit';
import { usePalette } from '@/components/academic/theme';
import { AppIcon, Brand, Copy, IconButton, IdentityPanel, Message, Screen, type IconName } from '@/components/academic/ui';
import { describe } from '@/lib/api';
import { useSession } from '@/lib/session';

const shortcuts: { label: string; icon: IconName; href: Href }[] = [
  { label: 'Data Mahasiswa', icon: 'school', href: { pathname: '/mahasiswa', params: { sort: 'name', facultyId: '' } } },
  { label: 'Fakultas', icon: 'account-balance', href: '/fakultas' },
  { label: 'Laporan', icon: 'description', href: '/laporan' },
  { label: 'Kartu Mahasiswa', icon: 'badge', href: '/kartu' },
  { label: 'Riwayat Pendataan', icon: 'history', href: { pathname: '/mahasiswa', params: { sort: 'recent', facultyId: '' } } },
  { label: 'Statistik', icon: 'bar-chart', href: '/statistik' },
];

const gif = require('@/assets/images/academic-banner.gif');
const still = require('@/assets/images/academic-banner-still.png');

export function Home() {
  const palette = usePalette();
  const { signOut } = useSession();
  const { width, fontScale } = useWindowDimensions();
  const [reduced, setReduced] = useState(true);
  const [badGif, setBadGif] = useState(false);
  const [issue, setIssue] = useState('');
  const leaving = useRef(false);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => { if (active) setReduced(value); });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { active = false; sub.remove(); };
  }, []);

  const [measuredWidth, setMeasuredWidth] = useState(0);
  const available = measuredWidth || Math.min(840, width) - (width < 360 ? 32 : 40);
  const minTile = 104 * Math.max(1, fontScale * 0.95);
  const columns = Math.max(1, Math.min(3, Math.floor((available + 8) / (minTile + 8))));
  const cellWidth = (available - 8 * (columns - 1)) / columns;
  const showGif = !reduced && !badGif;
  async function leave() {
    if (leaving.current) return;
    leaving.current = true;
    setIssue('');
    try {
      await signOut();
    } catch (error) {
      setIssue(describe(error));
    } finally {
      leaving.current = false;
    }
  }
  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, gap: 8 }}>
        <View style={{ flex: 1 }}><Brand compact /></View>
        <IconButton name="logout" label="Keluar" onPress={() => Alert.alert('Keluar dari aplikasi?', 'Masuk kembali untuk membuka data mahasiswa.', [
          { text: 'Batal', style: 'cancel' }, { text: 'Keluar', onPress: () => void leave() },
        ])} />
      </View>
      {!!issue && <Message text={issue} error />}
      <IdentityPanel artwork={showGif ? gif : still} animate={showGif} artworkKey={Number(showGif)}
        onArtworkError={() => setBadGif(true)}>
        <View accessibilityRole="header" style={{ maxWidth: 340 }}>
          <Copy kind={width / fontScale < 300 ? 'title' : 'brand'} tone="onPanel">Pendataan mahasiswa</Copy>
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.navigate({
          pathname: '/mahasiswa', params: { sort: 'name', facultyId: '', focus: String(Date.now()) },
        })}
          android_ripple={{ color: palette.panelMuted }}
          style={({ pressed }) => ({
            minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14,
            paddingVertical: 10, borderRadius: 12, backgroundColor: palette.onPanel, opacity: pressed ? 0.9 : 1,
          })}>
          <AppIcon name="search" tone="panel" />
          <Copy kind="label" tone="panel" style={{ flex: 1 }}>Cari nama atau NIM</Copy>
          <AppIcon name="arrow-forward" size={20} tone="panel" />
        </Pressable>
      </IdentityPanel>
      <View style={{ gap: 10 }}>
        <Copy kind="heading">Fitur akademik</Copy>
        <View onLayout={(event) => setMeasuredWidth(event.nativeEvent.layout.width)}
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {shortcuts.map((item) => (
            <Pressable key={item.label} accessibilityRole="button" accessibilityLabel={item.label} onPress={() => router.navigate(item.href)}
              android_ripple={{ color: palette.selected }}
              style={({ pressed }) => ({
                width: Math.floor(cellWidth), minHeight: 94, padding: 10, gap: 8, borderRadius: 16, borderWidth: 1,
                alignItems: 'flex-start', borderColor: palette.divider,
                backgroundColor: pressed ? palette.selected : palette.surface,
              })}>
              <View style={{ borderRadius: 10, padding: 6, backgroundColor: palette.selected }}>
                <AppIcon name={item.icon} size={20} />
              </View>
              <Copy kind="label">{item.label}</Copy>
            </Pressable>
          ))}
        </View>
      </View>
      <AppCredit />
    </Screen>
  );
}
