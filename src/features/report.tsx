import { useQuery } from '@tanstack/react-query';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { FlatList, Platform, View } from 'react-native';

import { Select } from '@/components/academic/choices';
import { StudentAvatar } from '@/components/academic/student-avatar';
import { usePalette } from '@/components/academic/theme';
import { AppIcon, Button, Copy, Heading, Loading, Message, Screen, Surface } from '@/components/academic/ui';
import { describe, genderLabel, type Report } from '@/lib/api';
import { renderReport } from '@/lib/report-files';
import { useSession } from '@/lib/session';
import { useFaculties } from './students';

const date = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

export function ReportScreen() {
  const { api } = useSession();
  const palette = usePalette();
  const faculties = useFaculties();
  const [faculty, setFaculty] = useState('');
  const [printing, setPrinting] = useState<'render' | 'print' | 'share' | null>(null);
  const [issue, setIssue] = useState('');
  const inFlight = useRef(false);
  const [ready, setReady] = useState<{ report: Report; uri: string }>();
  const query = useQuery({
    queryKey: ['report', faculty],
    queryFn: ({ signal }) => api<Report>(`/reports/students${faculty ? `?facultyId=${encodeURIComponent(faculty)}` : ''}`, { signal }),
  });
  const report = query.data;
  const uri = ready?.report === report ? ready?.uri : undefined;

  async function handle(action: 'render' | 'print' | 'share') {
    if (!report?.total || inFlight.current) return;
    inFlight.current = true;
    setPrinting(action);
    setIssue('');
    try {
      if (action === 'render') {
        const file = await renderReport(report);
        if (file) setReady({ report, uri: file });
      } else if (uri && action === 'print') {
        await Print.printAsync({ uri });
      } else if (uri && await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Bagikan laporan mahasiswa' });
      } else {
        setIssue('Berbagi PDF tidak tersedia pada perangkat ini.');
      }
    } catch (error) {
      setIssue(describe(error));
    } finally {
      inFlight.current = false;
      setPrinting(null);
    }
  }

  return (
    <Screen scroll={false}>
      <FlatList
        data={query.isSuccess ? report?.rows : undefined} keyExtractor={(row) => row.nim}
        refreshing={query.isRefetching} onRefresh={() => void query.refetch()}
        contentContainerStyle={{ paddingBottom: 32 }}
        ListHeaderComponent={<View style={{ gap: 16, paddingBottom: 12 }}>
          <Heading>Laporan</Heading>
          <Surface>
            <Select label="Cakupan fakultas" value={faculty} options={[
              { value: '', label: 'Semua fakultas' },
              ...(faculties.data ?? []).map((item) => ({ value: item.id, label: item.name })),
            ]} onChange={(value) => { setFaculty(value); setReady(undefined); setIssue(''); }} disabled={!!printing} />
            {faculties.isError && <Message text={describe(faculties.error)} error
              action={<Button label="Muat kembali fakultas" variant="outline" onPress={() => void faculties.refetch()} />} />}
            {query.isPending ? <Loading /> : query.isError ? <Message error text={describe(query.error)}
              action={<Button label="Coba lagi" variant="outline" onPress={() => void query.refetch()} />} /> : report && (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                  <View style={{ padding: 10, borderRadius: 12, backgroundColor: palette.selected }}><AppIcon name="description" /></View>
                  <View style={{ gap: 4, flex: 1 }}>
                    <Copy kind="heading" style={{ fontVariant: ['tabular-nums'] }}>{report.total} mahasiswa</Copy>
                    <Copy kind="caption" tone="secondary">{date.format(new Date(report.generatedAt))} WIB</Copy>
                  </View>
                </View>
                {!!issue && <Message text={issue} error />}
                {!!uri ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  <Button icon="print" label="Cetak" onPress={() => void handle('print')}
                    disabled={query.isFetching || printing === 'share'} busy={printing === 'print'} />
                  <Button icon="share" label="Bagikan PDF" onPress={() => void handle('share')} variant="outline"
                    disabled={query.isFetching || printing === 'print'} busy={printing === 'share'} />
                </View> : <Button label={Platform.OS === 'web' ? 'Cetak' : 'Siapkan PDF'} icon="picture-as-pdf"
                  disabled={!report.total || query.isFetching} busy={printing === 'render'} onPress={() => void handle('render')} />}
              </>
            )}
          </Surface>
          {query.isSuccess && <Copy kind="heading">Pratinjau laporan</Copy>}
        </View>}
        ListEmptyComponent={query.isSuccess ? <Message text="Belum ada data yang bisa dicetak untuk cakupan ini." /> : undefined}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: palette.divider }} />}
        renderItem={({ item, index }) => (
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 14, backgroundColor: palette.surface }}>
            <StudentAvatar photo={item.photoBase64} size={48} label="Foto mahasiswa" />
            <View style={{ flex: 1, gap: 3 }}>
              <Copy kind="label">{index + 1}. {item.name}</Copy>
              <Copy kind="caption" tone="secondary" style={{ fontVariant: ['tabular-nums'] }}>{item.nim}</Copy>
              <Copy kind="caption" tone="secondary">{genderLabel(item.gender)} · {item.faculty.name}</Copy>
            </View>
          </View>
        )}
      />
    </Screen>
  );
}
