import { useQuery } from '@tanstack/react-query';
import { View } from 'react-native';

import { usePalette } from '@/components/academic/theme';
import { Button, Copy, Heading, Loading, Message, Screen } from '@/components/academic/ui';
import { describe, genderLabel, type Statistics } from '@/lib/api';
import { useSession } from '@/lib/session';

export default function StatisticsScreen() {
  const { api } = useSession();
  const palette = usePalette();
  const result = useQuery({ queryKey: ['statistics'], queryFn: ({ signal }) => api<Statistics>('/students/statistics', { signal }) });

  function row(label: string, count: number) {
    return (
      <View key={label} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12,
        borderBottomColor: palette.divider, borderBottomWidth: 1, paddingVertical: 8 }}>
        <Copy style={{ flex: 1 }}>{label}</Copy><Copy kind="heading" style={{ fontVariant: ['tabular-nums'] }}>{count}</Copy>
      </View>
    );
  }
  return (
    <Screen>
      <Heading back>Statistik</Heading>
      {result.isPending ? <Loading /> : result.isError ? <Message text={describe(result.error)} error
        action={<Button label="Coba lagi" variant="outline" onPress={() => void result.refetch()} />} /> : (
        <>
          <View style={{ borderRadius: 16, gap: 8, padding: 20, backgroundColor: palette.selected }}>
            <Copy kind="label" tone="primary">Jumlah mahasiswa</Copy>
            <Copy kind="metric" tone="primary" style={{ fontVariant: ['tabular-nums'] }}>{result.data.total}</Copy>
          </View>
          {result.data.total === 0 && <Message text="Belum ada data mahasiswa." />}
          <View>
            <Copy kind="heading">Menurut fakultas</Copy>
            {result.data.byFaculty.map(({ faculty, count }) => row(faculty.name, count))}
          </View>
          <View>
            <Copy kind="heading">Menurut jenis kelamin</Copy>
            {result.data.byGender.map(({ gender, count }) => row(genderLabel(gender), count))}
          </View>
        </>
      )}
    </Screen>
  );
}
