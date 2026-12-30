import { useQuery } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { describe, genderLabel, type Student } from '@/lib/api';
import { useSession } from '@/lib/session';
import { encodeCode39, printStudentCard } from '@/lib/student-card';
import { ApplePressable } from './motion';
import { useIsDark } from './theme';
import { AppIcon, Button, Copy, Message } from './ui';

const cardDate = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeZone: 'Asia/Jakarta',
});

const PVC_BLUE = '#0066CC';
const PVC_BLUE_DARK = '#004C99';
const PVC_INK = '#1C2026';
const PVC_MUTED = '#5C6470';
const PVC_LABEL = '#64748B';
const PVC_BORDER = '#CBD5E1';
const PVC_FOOTER_BG = '#F6F8FB';
const PVC_FOOTER_BORDER = '#E2E8F0';
const PVC_SECURITY_BG = '#1C2026';

async function copyText(value: string) {
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {
      // Fall through to expo-clipboard or DOM fallback.
    }
  }
  await Clipboard.setStringAsync(value);
}

function Code39Barcode({ nim }: { nim: string }) {
  const { modules } = encodeCode39(nim);
  return (
    <View accessible={false} style={styles.barcodeQuietZone}>
      <View style={styles.barcodeBars}>
        {modules.map((mod, idx) => (
          <View
            key={idx}
            style={{
              flex: mod.weight,
              height: 44,
              backgroundColor: mod.bar ? '#111111' : 'transparent',
            }}
          />
        ))}
      </View>
    </View>
  );
}

export function StudentIdCard({ student }: { student: Student }) {
  const { api } = useSession();
  const dark = useIsDark();
  const { width } = useWindowDimensions();
  const compact = width < 480;
  const progress = useSharedValue(0);
  const [flipped, setFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [issue, setIssue] = useState('');
  const [failedPhoto, setFailedPhoto] = useState<string>();
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const printLock = useRef(false);

  const photoQuery = useQuery({
    queryKey: ['student-photo', student.id, student.photoRevision, 'profile'],
    enabled: student.photoRevision != null,
    staleTime: Infinity,
    gcTime: 30_000,
    retry: false,
    queryFn: ({ signal }) =>
      api<{ photoBase64: string }>(
        `/students/${encodeURIComponent(student.id)}/photo?size=profile`,
        { signal },
      ),
  });

  const photoBase64 = photoQuery.data?.photoBase64 ?? null;
  const showPhoto = !!photoBase64 && failedPhoto !== photoBase64;

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    };
  }, []);

  const toggle = () => {
    const next = flipped ? 0 : 1;
    setFlipped(!flipped);
    progress.set(
      withTiming(next, {
        duration: 460,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }),
    );
  };

  const handleCopy = async () => {
    setIssue('');
    try {
      await copyText(student.nim);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setIssue('NIM belum dapat disalin. Coba lagi.');
    }
  };

  const handlePrint = async () => {
    if (printLock.current) return;
    printLock.current = true;
    setPrinting(true);
    setIssue('');
    try {
      await printStudentCard(student, showPhoto ? photoBase64 : null);
    } catch (error) {
      setIssue(describe(error));
    } finally {
      printLock.current = false;
      setPrinting(false);
    }
  };

  const frontStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(progress.value, [0, 1], [0, 180]);
    const opacity = interpolate(progress.value, [0, 0.49, 0.5, 1], [1, 1, 0, 0]);
    return {
      opacity,
      transform: [{ perspective: 1200 }, { rotateY: `${rotateY}deg` }],
    };
  });

  const backStyle = useAnimatedStyle(() => {
    const rotateY = interpolate(progress.value, [0, 1], [180, 360]);
    const opacity = interpolate(progress.value, [0, 0.49, 0.5, 1], [0, 0, 1, 1]);
    return {
      opacity,
      transform: [{ perspective: 1200 }, { rotateY: `${rotateY}deg` }],
    };
  });

  const cardShadow = {
    shadowColor: '#0F172A',
    shadowOpacity: dark ? 0.45 : 0.14,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  };

  const photoWidth = compact ? 78 : 104;
  const photoHeight = compact ? 104 : 138;

  return (
    <View style={styles.container}>
      <ApplePressable
        accessibilityRole="button"
        accessibilityLabel={
          flipped
            ? `Sisi belakang KTM ${student.name}, NIM ${student.nim}. Ketuk untuk melihat sisi depan.`
            : `Kartu Tanda Mahasiswa ${student.name}, NIM ${student.nim}, ${student.faculty.name}. Ketuk untuk membalik.`
        }
        onPress={toggle}
        scaleTo={0.985}
        highlightTone="none"
        style={styles.cardStage}
      >
        <View style={styles.flipWrap}>
          {/* Front Face — CR80 Institutional PVC */}
          <Animated.View
            pointerEvents={flipped ? 'none' : 'auto'}
            style={[
              styles.cardFace,
              cardShadow,
              { minHeight: compact ? 256 : 326 },
              frontStyle,
            ]}
          >
            {/* Academic Blue Header Band */}
            <View style={[styles.frontHeader, compact && styles.frontHeaderCompact]}>
              <View style={styles.brandRow}>
                <View style={[styles.logoBadge, compact && styles.logoBadgeCompact]}>
                  <Image
                    source={require('@/assets/images/ubd-emblem.png')}
                    style={{ width: compact ? 22 : 28, height: compact ? 22 : 28 }}
                    contentFit="contain"
                    accessible={false}
                  />
                </View>
                <View style={{ flexShrink: 1 }}>
                  <Copy
                    kind="label"
                    style={[styles.brandTitle, compact && { fontSize: 11.5, lineHeight: 15 }]}
                  >
                    UNIVERSITAS BUDDHI DHARMA
                  </Copy>
                  <Copy
                    kind="fine"
                    style={[styles.brandSub, compact && { fontSize: 9.5, lineHeight: 12 }]}
                  >
                    KARTU TANDA MAHASISWA
                  </Copy>
                </View>
              </View>
              <View style={styles.ktmBadge}>
                <Copy kind="fine" style={styles.ktmBadgeText}>
                  KTM
                </Copy>
              </View>
            </View>

            {/* PVC White Body */}
            <View style={[styles.frontBody, compact && styles.frontBodyCompact]}>
              <Image
                source={require('@/assets/images/ubd-emblem.png')}
                style={[styles.watermark, compact && styles.watermarkCompact]}
                contentFit="contain"
                accessible={false}
              />

              {/* Formal 3:4 Portrait Photo */}
              <View
                style={[
                  styles.photoFrame,
                  { width: photoWidth, height: photoHeight },
                ]}
              >
                {showPhoto ? (
                  <Image
                    source={`data:image/jpeg;base64,${photoBase64}`}
                    cachePolicy="none"
                    recyclingKey={photoBase64}
                    contentFit="cover"
                    accessibilityLabel={`Foto ${student.name}`}
                    style={StyleSheet.absoluteFill}
                    onError={() => setFailedPhoto(photoBase64)}
                  />
                ) : (
                  <View style={styles.photoFallback}>
                    <AppIcon name="person" size={compact ? 42 : 56} color="#94A3B8" />
                  </View>
                )}
              </View>

              {/* Structured Identity Fields */}
              <View style={styles.identityCol}>
                <View style={{ gap: 2 }}>
                  <Copy kind="fine" style={styles.fieldLabel}>
                    NAMA MAHASISWA
                  </Copy>
                  <Copy
                    kind="heading"
                    style={[
                      styles.studentName,
                      compact && { fontSize: 15.5, lineHeight: 20 },
                    ]}
                  >
                    {student.name}
                  </Copy>
                </View>

                <View style={{ gap: 2 }}>
                  <Copy kind="fine" style={styles.fieldLabel}>
                    NOMOR INDUK MAHASISWA
                  </Copy>
                  <Copy
                    kind="heading"
                    style={[
                      styles.studentNim,
                      compact && { fontSize: 15, lineHeight: 19 },
                    ]}
                  >
                    {student.nim}
                  </Copy>
                </View>

                <View style={styles.metaRow}>
                  <View style={styles.metaColWide}>
                    <Copy kind="fine" style={styles.fieldLabel}>
                      FAKULTAS
                    </Copy>
                    <Copy
                      kind="captionStrong"
                      style={[styles.metaValue, compact && { fontSize: 12, lineHeight: 16 }]}
                    >
                      {student.faculty.name}
                    </Copy>
                  </View>
                  <View style={styles.metaColNarrow}>
                    <Copy kind="fine" style={styles.fieldLabel}>
                      JENIS KELAMIN
                    </Copy>
                    <Copy
                      kind="captionStrong"
                      style={[styles.metaValue, compact && { fontSize: 12, lineHeight: 16 }]}
                    >
                      {genderLabel(student.gender)}
                    </Copy>
                  </View>
                </View>
              </View>
            </View>

            {/* Footer Strip */}
            <View style={[styles.cardFooter, compact && styles.cardFooterCompact]}>
              <Copy kind="fine" style={styles.footerMuted}>
                Tercatat {cardDate.format(new Date(student.createdAt))}
              </Copy>
              <View style={styles.flipHint}>
                <AppIcon name="flip" size={14} color={PVC_BLUE} />
                <Copy kind="fine" style={styles.flipHintText}>
                  Balik kartu
                </Copy>
              </View>
            </View>
          </Animated.View>

          {/* Back Face — Institutional Verification & Scannable Code 39 Barcode */}
          <Animated.View
            pointerEvents={flipped ? 'auto' : 'none'}
            style={[
              styles.cardFace,
              styles.cardBack,
              cardShadow,
              backStyle,
            ]}
          >
            <View style={[styles.backBand, compact && styles.backBandCompact]}>
              <Copy kind="fine" style={styles.backBandTitle}>
                UNIVERSITAS BUDDHI DHARMA
              </Copy>
              <Copy kind="fine" style={styles.backBandSub}>
                IDENTITAS INTERNAL
              </Copy>
            </View>

            <View style={[styles.backBody, compact && styles.backBodyCompact]}>
              <View style={{ gap: 5 }}>
                <Copy kind="fine" style={[styles.noteText, compact && { fontSize: 10.5, lineHeight: 15 }]}>
                  1. Kartu ini merupakan referensi identitas mahasiswa pada sistem akademik internal Universitas Buddhi Dharma.
                </Copy>
                <Copy kind="fine" style={[styles.noteText, compact && { fontSize: 10.5, lineHeight: 15 }]}>
                  2. Barcode di bawah menggunakan standar Code 39 untuk Nomor Induk Mahasiswa (NIM).
                </Copy>
                <Copy kind="fine" style={[styles.noteText, compact && { fontSize: 10.5, lineHeight: 15 }]}>
                  3. Hubungi petugas administrasi akademik apabila terdapat ketidaksesuaian data.
                </Copy>
              </View>

              <View style={styles.barcodeCard}>
                <Code39Barcode nim={student.nim} />
                <Copy kind="captionStrong" style={styles.barcodeNim}>
                  {student.nim}
                </Copy>
              </View>
            </View>

            <View style={[styles.cardFooter, compact && styles.cardFooterCompact]}>
              <View style={styles.footerBrand}>
                <Image
                  source={require('@/assets/images/ubd-emblem.png')}
                  style={{ width: 16, height: 16 }}
                  contentFit="contain"
                  accessible={false}
                />
                <Copy kind="fine" style={styles.footerBrandText}>
                  Administrasi Akademik
                </Copy>
              </View>
              <View style={styles.flipHint}>
                <AppIcon name="flip" size={14} color={PVC_BLUE} />
                <Copy kind="fine" style={styles.flipHintText}>
                  Sisi depan
                </Copy>
              </View>
            </View>
          </Animated.View>
        </View>
      </ApplePressable>

      {photoQuery.isError && (
        <Message
          error
          text="Foto mahasiswa pada kartu belum dapat dimuat."
          action={
            <Button
              label="Muat ulang foto"
              variant="outline"
              onPress={() => void photoQuery.refetch()}
            />
          }
        />
      )}

      {!!issue && <Message error text={issue} />}

      {/* Primary & Utility Card Actions */}
      <View style={styles.actionsGrid}>
        <Button
          label={flipped ? 'Sisi depan' : 'Balik kartu'}
          icon="flip"
          variant="tonal"
          onPress={toggle}
          style={styles.actionBtn}
        />
        <Button
          label={copied ? 'NIM tersalin' : 'Salin NIM'}
          icon={copied ? 'check' : 'content-copy'}
          variant="outline"
          onPress={() => void handleCopy()}
          style={styles.actionBtn}
        />
        <Button
          label="Cetak KTM"
          icon="print"
          variant="outline"
          busy={printing}
          onPress={() => void handlePrint()}
          style={styles.actionBtn}
        />
        <Button
          label="Buka detail"
          icon="person-outline"
          variant="pearl"
          onPress={() => router.push({ pathname: '/mahasiswa/[id]', params: { id: student.id } })}
          style={styles.actionBtn}
        />
      </View>

      <Copy kind="fine" tone="secondary" style={styles.specCaption}>
        Standar ukuran cetak CR80 · 85,6 × 54 mm (depan & belakang)
      </Copy>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 540,
    alignSelf: 'center',
    gap: 18,
  },
  cardStage: {
    width: '100%',
  },
  flipWrap: {
    width: '100%',
    position: 'relative',
  },
  cardFace: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: PVC_BORDER,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    backfaceVisibility: 'hidden',
    justifyContent: 'space-between',
  },
  cardBack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  frontHeader: {
    backgroundColor: PVC_BLUE,
    borderBottomWidth: 2,
    borderBottomColor: PVC_BLUE_DARK,
    paddingHorizontal: 18,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  frontHeaderCompact: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  logoBadgeCompact: {
    width: 30,
    height: 30,
    borderRadius: 7,
  },
  brandTitle: {
    color: '#FFFFFF',
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    lineHeight: 17,
    letterSpacing: 0.4,
  },
  brandSub: {
    color: 'rgba(255,255,255,0.88)',
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10.5,
    lineHeight: 13,
    letterSpacing: 0.9,
  },
  ktmBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.36)',
    flexShrink: 0,
  },
  ktmBadgeText: {
    color: '#FFFFFF',
    fontFamily: 'Inter_700Bold',
    fontSize: 10.5,
    lineHeight: 13,
    letterSpacing: 0.8,
  },
  frontBody: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 18,
    paddingHorizontal: 18,
    paddingVertical: 18,
    backgroundColor: '#FFFFFF',
    position: 'relative',
    overflow: 'hidden',
  },
  frontBodyCompact: {
    gap: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  watermark: {
    position: 'absolute',
    right: -18,
    bottom: -24,
    width: 132,
    height: 132,
    opacity: 0.055,
  },
  watermarkCompact: {
    width: 100,
    height: 100,
    right: -16,
    bottom: -20,
  },
  photoFrame: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#EDF2F7',
    overflow: 'hidden',
    flexShrink: 0,
  },
  photoFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EDF2F7',
  },
  identityCol: {
    flex: 1,
    minWidth: 0,
    gap: 11,
  },
  fieldLabel: {
    color: PVC_LABEL,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9.5,
    lineHeight: 12,
    letterSpacing: 0.7,
  },
  studentName: {
    color: PVC_INK,
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    lineHeight: 23,
    letterSpacing: -0.25,
  },
  studentNim: {
    color: PVC_BLUE,
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    lineHeight: 22,
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 16,
    rowGap: 8,
    paddingTop: 2,
  },
  metaColWide: {
    flexGrow: 1.4,
    flexShrink: 1,
    minWidth: 110,
    gap: 2,
  },
  metaColNarrow: {
    flexGrow: 0.7,
    flexShrink: 0,
    minWidth: 74,
    gap: 2,
  },
  metaValue: {
    color: PVC_INK,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    lineHeight: 17,
  },
  cardFooter: {
    backgroundColor: PVC_FOOTER_BG,
    borderTopWidth: 1,
    borderTopColor: PVC_FOOTER_BORDER,
    paddingHorizontal: 18,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardFooterCompact: {
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  footerMuted: {
    color: PVC_MUTED,
    fontSize: 11.5,
    lineHeight: 15,
  },
  footerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerBrandText: {
    color: PVC_INK,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    lineHeight: 15,
  },
  flipHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  flipHintText: {
    color: PVC_BLUE,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11.5,
    lineHeight: 15,
  },
  backBand: {
    backgroundColor: PVC_SECURITY_BG,
    paddingHorizontal: 18,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  backBandCompact: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  backBandTitle: {
    color: '#FFFFFF',
    fontFamily: 'Inter_700Bold',
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.6,
  },
  backBandSub: {
    color: 'rgba(255,255,255,0.72)',
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    lineHeight: 13,
    letterSpacing: 0.6,
  },
  backBody: {
    flex: 1,
    paddingHorizontal: 18,
    paddingVertical: 16,
    justifyContent: 'space-between',
    gap: 14,
    backgroundColor: '#FFFFFF',
  },
  backBodyCompact: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  noteText: {
    color: '#475569',
    fontSize: 11.5,
    lineHeight: 16,
  },
  barcodeCard: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: PVC_FOOTER_BORDER,
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
  },
  barcodeQuietZone: {
    width: '100%',
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  barcodeBars: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  barcodeNim: {
    color: PVC_INK,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    lineHeight: 16,
    letterSpacing: 2.2,
    fontVariant: ['tabular-nums'],
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionBtn: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 148,
  },
  specCaption: {
    textAlign: 'center',
  },
});
