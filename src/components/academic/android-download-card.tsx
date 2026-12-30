import { useQuery } from '@tanstack/react-query';
import { Platform, StyleSheet, View } from 'react-native';

import { apiBase, request, type ApkDownloadMeta } from '@/lib/api';
import { ApplePressable } from './motion';
import { radii, useIsDark, usePalette } from './theme';
import { AppIcon, Copy } from './ui';

function formatBytes(bytes?: number) {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  }
  return `${Math.round(bytes / 1024)} KB`;
}

export function AndroidDownloadCard({ compact = false }: { compact?: boolean }) {
  const palette = usePalette();
  const dark = useIsDark();
  const isWeb = Platform.OS === 'web';

  const meta = useQuery({
    queryKey: ['apk-download-meta'],
    enabled: isWeb,
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: ({ signal }) => request<ApkDownloadMeta>('/downloads/android-apk/meta', { signal }),
  });

  if (!isWeb || !meta.data?.available) return null;

  const { version, fileName, sizeBytes } = meta.data;
  const href = `${apiBase}/downloads/android-apk`;
  const detailParts = [version, formatBytes(sizeBytes)].filter(Boolean).join(' · ');

  function triggerDownload() {
    if (typeof document === 'undefined') return;
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.download = fileName ?? 'Akademik-UBD.apk';
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: palette.surface,
          borderColor: palette.divider,
          padding: compact ? 14 : 16,
          shadowColor: '#0F172A',
          shadowOpacity: dark ? 0 : 0.04,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 2 },
        },
      ]}
    >
      <View
        style={[
          styles.iconBadge,
          {
            backgroundColor: palette.primarySoft,
            borderColor: dark ? 'rgba(41,151,255,0.28)' : 'rgba(0,102,204,0.16)',
          },
        ]}
      >
        <AppIcon name="android" size={22} tone="primary" />
      </View>
      <View style={{ flex: 1, minWidth: 140, gap: 2 }}>
        <Copy kind="bodyStrong">Aplikasi Android (APK)</Copy>
        <Copy kind="caption" tone="secondary">
          {detailParts ? `Unduh langsung · ${detailParts}` : 'Unduh langsung untuk perangkat Android'}
        </Copy>
      </View>
      <ApplePressable
        accessibilityRole="link"
        accessibilityLabel={`Unduh APK Android${version ? ` versi ${version}` : ''}`}
        onPress={triggerDownload}
        scaleTo={0.96}
        highlightTone="light"
        contentStyle={[
          styles.button,
          {
            backgroundColor: palette.primaryFill,
          },
        ]}
      >
        <AppIcon name="download" size={18} tone="onPrimary" />
        <Copy kind="captionStrong" tone="onPrimary">
          Unduh APK
        </Copy>
      </ApplePressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
