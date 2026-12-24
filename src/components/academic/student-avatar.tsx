import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';

import type { Student } from '@/lib/api';
import { useSession } from '@/lib/session';
import { usePalette } from './theme';
import { AppIcon, Button, Copy } from './ui';

export function StudentAvatar({
  photo,
  size,
  label,
  inverse = false,
  onDarkCard = false,
}: {
  photo?: string | null;
  size: number;
  label?: string;
  inverse?: boolean;
  onDarkCard?: boolean;
}) {
  const palette = usePalette();
  const [failedPhoto, setFailedPhoto] = useState<string>();
  const available = !!photo && failedPhoto !== photo;
  const bg = onDarkCard
    ? palette.idCardElevated
    : inverse
      ? palette.panelElevated
      : palette.surfaceMuted;
  const borderColor = onDarkCard
    ? palette.idCardBorder
    : inverse
      ? palette.panelBorder
      : palette.divider;
  const iconTone = onDarkCard ? 'idCardMuted' : inverse ? 'panelMuted' : 'secondary';
  return (
    <View
      accessible={!!label}
      accessibilityRole={label ? 'image' : undefined}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
      accessibilityElementsHidden={!label}
      accessibilityLabel={label && (available ? label : 'Foto profil kosong')}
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
      <AppIcon
        name="person"
        size={size * 0.58}
        tone={iconTone}
      />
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
