import { useQuery } from '@tanstack/react-query';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { FlatList, Platform, View } from 'react-native';

import { Select } from '@/components/academic/choices';
import { StudentAvatar } from '@/components/academic/student-avatar';
import { usePalette } from '@/components/academic/theme';
import { Button, Copy, Heading, Loading, Message, Screen } from '@/components/academic/ui';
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
  const [printing, setPrinting] = useState(false);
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
    setPrinting(true);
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
      setPrinting(false);
    }
  }

  return (
    <Screen scroll={false}>
      <Heading>Laporan</Heading>
      <Select label="Cakupan fakultas" value={faculty} options={[
        { value: '', label: 'Semua fakultas' },
        ...(faculties.data ?? []).map((item) => ({ value: item.id, label: item.name })),
      ]} onChange={(value) => { setFaculty(value); setReady(undefined); setIssue(''); }} disabled={printing} />
      {faculties.isError && <Message text={describe(faculties.error)} error
        action={<Button label="Muat kembali fakultas" variant="outline" onPress={() => void faculties.refetch()} />} />}
      {query.isPending ? <Loading /> : query.isError ? <Message error text={describe(query.error)}
        action={<Button label="Coba lagi" variant="outline" onPress={() => void query.refetch()} />} /> : report && (
        <>
          <View style={{ gap: 4 }}>
            <Copy kind="heading">{report.total} mahasiswa</Copy>
            <Copy kind="caption" tone="secondary">
              {report.faculty?.name ?? 'Semua fakultas'} · {date.format(new Date(report.generatedAt))} WIB
            </Copy>
          </View>
          {!!issue && <Message text={issue} error />}
          {!!uri && !printing ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Button icon="print" label="Cetak" onPress={() => void handle('print')} disabled={query.isFetching} />
            <Button icon="share" label="Bagikan PDF" onPress={() => void handle('share')} variant="outline" disabled={query.isFetching} />
          </View> : <Button label={Platform.OS === 'web' ? 'Cetak' : 'Siapkan PDF'} icon="picture-as-pdf"
            disabled={!report.total || query.isFetching} busy={printing} onPress={() => void handle('render')} />}
          <FlatList
            data={report.rows} keyExtractor={(row) => row.nim}
            refreshing={query.isFetching && !query.isPending} onRefresh={() => void query.refetch()}
            contentContainerStyle={{ paddingBottom: 32 }}
            ListEmptyComponent={<Message text="Belum ada data yang bisa dicetak untuk cakupan ini." />}
            ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: palette.divider }} />}
            renderItem={({ item, index }) => (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
                <StudentAvatar photo={item.photoBase64} size={48} label="Foto mahasiswa" />
                <View style={{ flex: 1, gap: 3 }}>
                  <Copy kind="label">{index + 1}. {item.name}</Copy>
                  <Copy tone="secondary">{item.nim} · {genderLabel(item.gender)}</Copy>
                  <Copy kind="caption" tone="secondary">{item.faculty.name}</Copy>
                </View>
              </View>
            )}
          />
        </>
      )}
    </Screen>
  );
}
