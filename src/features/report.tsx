import { useQuery } from '@tanstack/react-query';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { FlatList, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Select } from '@/components/academic/choices';
import { StudentAvatar } from '@/components/academic/student-avatar';
import { radii, useIsDark, usePalette } from '@/components/academic/theme';
import {
  AppIcon,
  Button,
  Copy,
  Heading,
  Loading,
  Message,
  Screen,
  Surface,
  WebRefreshButton,
} from '@/components/academic/ui';
import { describe, genderLabel, type Report } from '@/lib/api';
import { downloadReportPdfWeb, printReportWeb, renderReport } from '@/lib/report-files';
import { useSession } from '@/lib/session';
import { useFaculties } from './students';

const date = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
});

export function ReportScreen() {
  const { api } = useSession();
  const palette = usePalette();
  const dark = useIsDark();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 600;
  const faculties = useFaculties();
  const [faculty, setFaculty] = useState('');
  const [printing, setPrinting] = useState<'render' | 'print' | 'share' | 'download' | null>(null);
  const [issue, setIssue] = useState('');
  const inFlight = useRef(false);
  const [ready, setReady] = useState<{ report: Report; uri: string }>();

  const query = useQuery({
    queryKey: ['report', faculty],
    queryFn: ({ signal }) =>
      api<Report>(
        `/reports/students${faculty ? `?facultyId=${encodeURIComponent(faculty)}` : ''}`,
        { signal },
      ),
  });
  const report = query.data;
  const uri = ready?.report === report ? ready?.uri : undefined;
  const rows = query.isSuccess ? report?.rows ?? [] : [];

  async function handle(action: 'render' | 'print' | 'share' | 'download') {
    if (!report?.total || inFlight.current) return;
    inFlight.current = true;
    setPrinting(action);
    setIssue('');
    try {
      if (action === 'download') {
        await downloadReportPdfWeb(report, faculty);
      } else if (action === 'render') {
        const file = await renderReport(report);
        if (file) setReady({ report, uri: file });
      } else if (Platform.OS === 'web' && action === 'print') {
        await printReportWeb(report);
      } else if (uri && action === 'print') {
        await Print.printAsync({ uri });
      } else if (uri && (await Sharing.isAvailableAsync())) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Bagikan laporan mahasiswa',
        });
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

  // Offset above the floating capsule dock on compact phones
  const stickyBottom = wide ? Math.max(16, insets.bottom + 12) : Math.max(88, 76 + insets.bottom + 12);

  return (
    <Screen scroll={false} tabInset>
      <FlatList
        data={rows}
        keyExtractor={(row) => row.nim}
        refreshing={query.isRefetching}
        onRefresh={() => void query.refetch()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: wide ? 116 : 196 }}
        ListHeaderComponent={
          <View style={{ gap: 16, paddingBottom: 14 }}>
            <Heading
              subtitle="Pratinjau dan PDF A4 selalu memakai snapshot yang sama"
              action={
                <WebRefreshButton
                  busy={query.isFetching}
                  label="Muat ulang laporan"
                  onPress={() => {
                    setReady(undefined);
                    void query.refetch();
                  }}
                />
              }
            >
              Laporan
            </Heading>

            <Surface style={{ gap: 14 }}>
              <Select
                label="Cakupan fakultas"
                value={faculty}
                options={[
                  { value: '', label: 'Semua fakultas' },
                  ...(faculties.data ?? []).map((item) => ({
                    value: item.id,
                    label: item.name,
                  })),
                ]}
                onChange={(value) => {
                  setFaculty(value);
                  setReady(undefined);
                  setIssue('');
                }}
                disabled={!!printing}
              />
              {faculties.isError && (
                <Message
                  text={describe(faculties.error)}
                  error
                  action={
                    <Button
                      label="Muat kembali fakultas"
                      variant="outline"
                      onPress={() => void faculties.refetch()}
                    />
                  }
                />
              )}
              {query.isPending ? (
                <Loading />
              ) : query.isError ? (
                <Message
                  error
                  text={describe(query.error)}
                  action={
                    <Button
                      label="Coba lagi"
                      variant="outline"
                      onPress={() => void query.refetch()}
                    />
                  }
                />
              ) : (
                report && (
                  <View
                    style={[
                      styles.snapshotCard,
                      {
                        backgroundColor: palette.surfaceSubtle,
                        borderColor: palette.divider,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.snapshotIcon,
                        { backgroundColor: palette.primarySoft },
                      ]}
                    >
                      <AppIcon name="description" size={22} tone="primary" />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Copy
                        kind="metricMd"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        {report.total} mahasiswa
                      </Copy>
                      <Copy kind="caption" tone="secondary">
                        {report.faculty?.name ?? 'Semua fakultas'}
                      </Copy>
                      <Copy kind="fine" tone="secondary">
                        {date.format(new Date(report.generatedAt))} WIB
                      </Copy>
                    </View>
                  </View>
                )
              )}
              {!!issue && <Message text={issue} error />}
            </Surface>

            {query.isSuccess && (
              <Copy kind="heading">Pratinjau laporan</Copy>
            )}
          </View>
        }
        ListEmptyComponent={
          query.isSuccess ? (
            <Message text="Belum ada data yang bisa dicetak untuk cakupan ini." />
          ) : undefined
        }
        ItemSeparatorComponent={() => (
          <View
            style={{
              height: 1,
              backgroundColor: palette.divider,
              marginLeft: 76,
            }}
          />
        )}
        renderItem={({ item, index }) => {
          const isFirst = index === 0;
          const isLast = index === rows.length - 1;
          return (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                gap: 12,
                padding: 15,
                backgroundColor: palette.surface,
                borderColor: palette.divider,
                borderLeftWidth: 1,
                borderRightWidth: 1,
                borderTopWidth: isFirst ? 1 : 0,
                borderBottomWidth: isLast ? 1 : 0,
                borderTopLeftRadius: isFirst ? radii.lg : 0,
                borderTopRightRadius: isFirst ? radii.lg : 0,
                borderBottomLeftRadius: isLast ? radii.lg : 0,
                borderBottomRightRadius: isLast ? radii.lg : 0,
              }}
            >
              <StudentAvatar photo={item.photoBase64} size={48} label="Foto mahasiswa" />
              <View style={{ flex: 1, gap: 3 }}>
                <Copy kind="bodyStrong">
                  {index + 1}. {item.name}
                </Copy>
                <Copy
                  kind="caption"
                  tone="secondary"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {item.nim}
                </Copy>
                <Copy kind="caption" tone="secondary">
                  {genderLabel(item.gender)} · {item.faculty.name}
                </Copy>
              </View>
            </View>
          );
        }}
      />

      {/* Apple Floating Sticky Action Bar */}
      {report && (
        <View
          pointerEvents="box-none"
          style={[styles.stickyWrap, { bottom: stickyBottom }]}
        >
          <View
            style={[
              styles.stickyBar,
              {
                backgroundColor: palette.glass,
                borderColor: palette.glassBorder,
                shadowColor: '#000000',
                shadowOpacity: dark ? 0.45 : 0.12,
                shadowRadius: 20,
                shadowOffset: { width: 0, height: 6 },
                elevation: 8,
              },
            ]}
          >
            <View style={{ flex: 1, minWidth: 96, gap: 1 }}>
              <Copy
                kind="captionStrong"
                style={{ fontVariant: ['tabular-nums'] }}
                numberOfLines={1}
              >
                {report.total} data
              </Copy>
              <Copy kind="fine" tone="secondary" numberOfLines={1}>
                {Platform.OS === 'web'
                  ? report.total
                    ? 'PDF A4 siap unduh'
                    : 'Snapshot A4'
                  : uri
                    ? 'PDF siap cetak'
                    : 'Snapshot A4'}
              </Copy>
            </View>

            {Platform.OS === 'web' ? (
              <View style={{ flexDirection: 'row', gap: 8, flexShrink: 1 }}>
                <Button
                  icon="download"
                  label="Unduh PDF"
                  onPress={() => void handle('download')}
                  disabled={!report.total || query.isFetching || printing === 'print'}
                  busy={printing === 'download'}
                />
                <Button
                  icon="print"
                  label="Cetak"
                  variant="outline"
                  onPress={() => void handle('print')}
                  disabled={!report.total || query.isFetching || printing === 'download'}
                  busy={printing === 'print'}
                />
              </View>
            ) : uri ? (
              <View style={{ flexDirection: 'row', gap: 8, flexShrink: 1 }}>
                <Button
                  icon="print"
                  label="Cetak"
                  onPress={() => void handle('print')}
                  disabled={query.isFetching || printing === 'share'}
                  busy={printing === 'print'}
                />
                <Button
                  icon="share"
                  label="Bagikan"
                  variant="outline"
                  onPress={() => void handle('share')}
                  disabled={query.isFetching || printing === 'print'}
                  busy={printing === 'share'}
                />
              </View>
            ) : (
              <Button
                label="Siapkan PDF"
                icon="picture-as-pdf"
                disabled={!report.total || query.isFetching}
                busy={printing === 'render'}
                onPress={() => void handle('render')}
              />
            )}
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  snapshotCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  snapshotIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickyWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  stickyBar: {
    width: '100%',
    maxWidth: 816,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1,
  },
});
