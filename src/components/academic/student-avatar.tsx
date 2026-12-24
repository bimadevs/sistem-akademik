import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';

import type { StaffProfile, Student } from '@/lib/api';
import { useSession } from '@/lib/session';
import { usePalette } from './theme';
import { AppIcon, Button, Copy } from './ui';

export function initialsFromName(name?: string) {
  const cleaned = (name ?? '').trim();
  if (!cleaned) return '';
  const parts = cleaned.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return cleaned.slice(0, 2).toUpperCase();
}

export function StudentAvatar({
  photo,
  size,
  label,
  initials,
  inverse = false,
  onDarkCard = false,
}: {
  photo?: string | null;
  size: number;
  label?: string;
  initials?: string;
  inverse?: boolean;
  onDarkCard?: boolean;
}) {
  const palette = usePalette();
  const [failedPhoto, setFailedPhoto] = useState<string>();
  const available = !!photo && failedPhoto !== photo;
  const showInitials = !available && !!initials;
  const bg = onDarkCard
    ? palette.idCardElevated
    : inverse
      ? palette.panelElevated
      : showInitials
        ? palette.primarySoft
        : palette.surfaceMuted;
  const borderColor = onDarkCard
    ? palette.idCardBorder
    : inverse
      ? palette.panelBorder
      : showInitials
        ? palette.primaryFocus
        : palette.divider;
  const iconTone = onDarkCard ? 'idCardMuted' : inverse ? 'panelMuted' : 'secondary';
  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      accessibilityElementsHidden={!label}
      accessibilityLabel={label && (available ? label : initials ? `${label} (${initials})` : 'Foto profil kosong')}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: 'hidden',
        flexShrink: 0,
        backgroundColor: bg,
        borderWidth: 1,
        borderColor,
        justifyContent: 'center',
        alignItems: 'center',
      }}
    >
      {showInitials ? (
        <Copy
          kind="captionStrong"
          tone={onDarkCard ? 'idCardInk' : inverse ? 'onPanel' : 'primary'}
          style={{ fontSize: Math.max(11, Math.round(size * 0.36)), lineHeight: Math.round(size * 0.44) }}
        >
          {initials}
        </Copy>
      ) : (
        <AppIcon
          name="person"
          size={size * 0.58}
          tone={iconTone}
        />
      )}
      {available && (
        <Image
          source={`data:image/jpeg;base64,${photo}`}
          cachePolicy="none"
          recyclingKey={photo}
          contentFit="cover"
          accessible={false}
          style={{ position: 'absolute', width: size, height: size }}
          onError={() => setFailedPhoto(photo)}
        />
      )}
    </View>
  );
}

export function StoredStudentAvatar({
  student,
  size,
  thumbnail = false,
  inverse = false,
  onDarkCard = false,
}: {
  student?: Pick<Student, 'id' | 'photoRevision'>;
  size: number;
  thumbnail?: boolean;
  inverse?: boolean;
  onDarkCard?: boolean;
}) {
  const { api } = useSession();
  const variant = thumbnail ? 'thumbnail' : 'profile';
  const result = useQuery({
    queryKey: ['student-photo', student?.id, student?.photoRevision, variant],
    enabled: student?.photoRevision != null,
    staleTime: Infinity,
    gcTime: 30_000,
    retry: false,
    queryFn: ({ signal }) =>
      api<{ photoBase64: string }>(
        `/students/${encodeURIComponent(student!.id)}/photo?size=${variant}`,
        { signal },
      ),
  });

  return (
    <View style={{ alignItems: 'flex-start', gap: 8 }}>
      <StudentAvatar
        photo={result.data?.photoBase64}
        size={size}
        inverse={inverse}
        onDarkCard={onDarkCard}
        label={thumbnail ? undefined : 'Foto mahasiswa'}
      />
      {!thumbnail && result.isError && (
        <>
          <Copy kind="caption" tone={onDarkCard ? 'idCardMuted' : inverse ? 'panelMuted' : 'error'}>
            Foto tidak dapat dimuat.
          </Copy>
          <Button
            label="Muat ulang foto"
            variant={onDarkCard || inverse ? 'tonal' : 'outline'}
            onPress={() => void result.refetch()}
          />
        </>
      )}
    </View>
  );
}

export function StoredProfileAvatar({
  profile,
  size,
  thumbnail = false,
  inverse = false,
}: {
  profile?: Pick<StaffProfile, 'displayName' | 'photoRevision'>;
  size: number;
  thumbnail?: boolean;
  inverse?: boolean;
}) {
  const { api } = useSession();
  const variant = thumbnail ? 'thumbnail' : 'profile';
  const result = useQuery({
    queryKey: ['profile-photo', profile?.photoRevision, variant],
    enabled: profile?.photoRevision != null,
    staleTime: Infinity,
    gcTime: 30_000,
    retry: false,
    queryFn: ({ signal }) =>
      api<{ photoBase64: string }>(`/profile/photo?size=${variant}`, { signal }),
  });

  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <StudentAvatar
        photo={result.data?.photoBase64}
        initials={initialsFromName(profile?.displayName)}
        size={size}
        inverse={inverse}
        label={thumbnail ? undefined : 'Foto profil petugas'}
      />
      {!thumbnail && result.isError && (
        <>
          <Copy kind="caption" tone={inverse ? 'panelMuted' : 'error'}>
            Foto profil tidak dapat dimuat.
          </Copy>
          <Button
            label="Muat ulang foto"
            variant={inverse ? 'tonal' : 'outline'}
            onPress={() => void result.refetch()}
          />
        </>
      )}
    </View>
  );
}
