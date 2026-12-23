import { Image } from 'expo-image';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Pressable, View, useWindowDimensions } from 'react-native';

import { AppCredit } from '@/components/academic/app-credit';
import { usePalette } from '@/components/academic/theme';
import { AppIcon, Brand, Copy, IconButton, Message, Screen, type IconName } from '@/components/academic/ui';
import { describe } from '@/lib/api';
import { useSession } from '@/lib/session';

const shortcuts: { label: string; icon: IconName; href: Href }[] = [
  { label: 'Data Mahasiswa', icon: 'school', href: '/mahasiswa' },
  { label: 'Fakultas', icon: 'account-balance', href: '/fakultas' },
  { label: 'Laporan', icon: 'description', href: '/laporan' },
  { label: 'Kartu Mahasiswa', icon: 'badge', href: '/kartu' },
  { label: 'Riwayat Pendataan', icon: 'history', href: { pathname: '/mahasiswa', params: { sort: 'recent' } } },
  { label: 'Statistik', icon: 'bar-chart', href: '/statistik' },
];

const gif = require('@/assets/images/academic-banner.gif');
const still = require('@/assets/images/academic-banner-still.png');

export function Home() {
  const palette = usePalette();
  const { signOut } = useSession();
  const { width, fontScale } = useWindowDimensions();
  const [reduced, setReduced] = useState(true);
  const [visit, setVisit] = useState(0);
  const [badGif, setBadGif] = useState(false);
  const [issue, setIssue] = useState('');
  const leaving = useRef(false);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => { if (active) setReduced(value); });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { active = false; sub.remove(); };
  }, []);

  useFocusEffect(useCallback(() => {
    setVisit((n) => n + 1);
  }, []));

  const [measuredWidth, setMeasuredWidth] = useState(0);
  const available = measuredWidth || Math.min(840, width) - (width < 360 ? 32 : 40);
  const minTile = 96 * Math.max(1, fontScale * 0.90);
  const columns = Math.max(1, Math.min(3, Math.floor((available + 8) / (minTile + 8))));
  const cellWidth = (available - 8 * (columns - 1)) / columns;
  const showGif = visit > 0 && !reduced && !badGif;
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
      <View style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: '#421024' }}>
        <Image key={visit} source={showGif ? gif : still} contentFit="cover" accessible={false}
          enableLiveTextInteraction={false} autoplay={showGif} onError={() => setBadGif(true)}
          style={{ width: '100%', aspectRatio: 2.5 }} />
      </View>
      <Copy kind="title">Pendataan mahasiswa</Copy>
      <View onLayout={(event) => setMeasuredWidth(event.nativeEvent.layout.width)}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {shortcuts.map((item) => (
          <Pressable key={item.label} accessibilityRole="button" accessibilityLabel={item.label} onPress={() => router.navigate(item.href)}
            android_ripple={{ color: palette.selected }}
            style={({ pressed }) => ({
              width: Math.floor(cellWidth), minHeight: 96, padding: 10, gap: 8, borderRadius: 12, borderWidth: 1,
              alignItems: 'center', justifyContent: 'center', borderColor: palette.divider,
              backgroundColor: pressed ? palette.selected : palette.surface,
            })}>
            <AppIcon name={item.icon} size={26} />
            <Copy kind="label" style={{ textAlign: 'center' }}>{item.label}</Copy>
          </Pressable>
        ))}
      </View>
      <AppCredit />
    </Screen>
  );
}
