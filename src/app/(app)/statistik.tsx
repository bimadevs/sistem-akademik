import { useQuery } from '@tanstack/react-query';
import { View } from 'react-native';

import { usePalette } from '@/components/academic/theme';
import { AppIcon, Button, Copy, Heading, IdentityPanel, Loading, Message, Screen, Surface } from '@/components/academic/ui';
import { describe, genderLabel, type Statistics } from '@/lib/api';
import { useSession } from '@/lib/session';

export default function StatisticsScreen() {
  const { api } = useSession();
  const palette = usePalette();
  const result = useQuery({ queryKey: ['statistics'], queryFn: ({ signal }) => api<Statistics>('/students/statistics', { signal }) });

  function row(key: string, label: string, count: number, total: number) {
    const fraction = total ? count / total : 0;
    return (
      <View key={key} style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
          <Copy style={{ flex: 1 }}>{label}</Copy>
          <Copy kind="label" style={{ fontVariant: ['tabular-nums'] }}>{count}</Copy>
        </View>
        <View accessible={false} style={{ height: 6, borderRadius: 3, backgroundColor: palette.selected }}>
          <View style={{ width: `${fraction * 100}%`, height: 6, borderRadius: 3, backgroundColor: palette.primary }} />
        </View>
      </View>
    );
  }
  return (
    <Screen>
      <Heading back>Statistik</Heading>
      {result.isPending ? <Loading /> : result.isError ? <Message text={describe(result.error)} error
        action={<Button label="Coba lagi" variant="outline" onPress={() => void result.refetch()} />} /> : (
        <>
          <IdentityPanel>
            <AppIcon name="bar-chart" tone="panelMuted" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 12 }}>
              <Copy kind="metric" tone="onPanel" style={{ fontVariant: ['tabular-nums'] }}>{result.data.total}</Copy>
              <Copy kind="label" tone="panelMuted">mahasiswa tercatat</Copy>
            </View>
          </IdentityPanel>
          {result.data.total === 0 && <Message text="Belum ada data mahasiswa." />}
          <Surface>
            <Copy kind="heading">Menurut fakultas</Copy>
            {result.data.byFaculty.map(({ faculty, count }) => row(faculty.id, faculty.name, count, result.data.total))}
          </Surface>
          <Surface>
            <Copy kind="heading">Menurut jenis kelamin</Copy>
            {result.data.byGender.map(({ gender, count }) => row(gender, genderLabel(gender), count, result.data.total))}
          </Surface>
        </>
      )}
    </Screen>
  );
}
