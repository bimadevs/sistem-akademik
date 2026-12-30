import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AndroidDownloadCard } from '@/components/academic/android-download-card';
import { useConfirm } from '@/components/academic/confirm-dialog';
import { ApplePressable, Reveal, SkeletonBlock } from '@/components/academic/motion';
import { StoredProfileAvatar } from '@/components/academic/student-avatar';
import { useAppearance, usePalette, type AppearanceMode } from '@/components/academic/theme';
import {
  AppIcon,
  Button,
  Copy,
  Field,
  Heading,
  Message,
  Screen,
  SegmentedControl,
  Surface,
} from '@/components/academic/ui';
import { ApiError, describe, type StaffProfile } from '@/lib/api';
import { useSession } from '@/lib/session';
import { pickStudentPhoto } from '@/lib/student-photo-picker';

const dateFormat = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'long',
  timeZone: 'Asia/Jakarta',
});

const appearanceOptions: { value: AppearanceMode; label: string }[] = [
  { value: 'system', label: 'Sistem' },
  { value: 'light', label: 'Terang' },
  { value: 'dark', label: 'Gelap' },
];

export function ProfileScreen() {
  const palette = usePalette();
  const queryClient = useQueryClient();
  const { api, signOut } = useSession();
  const confirm = useConfirm();
  const { mode, setMode } = useAppearance();

  const profileQuery = useQuery({
    queryKey: ['profile'],
    queryFn: ({ signal }) => api<StaffProfile>('/profile', { signal }),
  });

  const profile = profileQuery.data;
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const displayName = nameDraft ?? profile?.displayName ?? '';

  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoNotice, setPhotoNotice] = useState<{ text: string; error?: boolean } | null>(null);

  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState('');
  const [nameSuccess, setNameSuccess] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordFields, setPasswordFields] = useState<Record<string, string[]>>({});
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const [signingOut, setSigningOut] = useState(false);
  const [sessionError, setSessionError] = useState('');
  const leaving = useRef(false);

  const trimmedName = displayName.trim();
  const canSaveName = !!profile && !savingName && trimmedName.length > 0 && trimmedName !== profile.displayName;

  async function applyPhoto(photoBase64: string | null) {
    setPhotoBusy(true);
    setPhotoNotice(null);
    try {
      const updated = await api<StaffProfile>('/profile', {
        method: 'PATCH',
        body: { photoBase64 },
      });
      queryClient.setQueryData(['profile'], updated);
      await queryClient.invalidateQueries({ queryKey: ['profile-photo'] });
      setPhotoNotice({
        text: photoBase64 === null ? 'Foto profil berhasil dihapus.' : 'Foto profil berhasil diperbarui.',
      });
    } catch (error) {
      setPhotoNotice({ text: describe(error), error: true });
    } finally {
      setPhotoBusy(false);
    }
  }

  async function choosePhoto() {
    if (photoBusy) return;
    setPhotoNotice(null);
    try {
      const base64 = await pickStudentPhoto();
      if (!base64) return;
      await applyPhoto(base64);
    } catch (error) {
      setPhotoNotice({
        text: error instanceof Error ? error.message : 'Foto tidak dapat diproses.',
        error: true,
      });
    }
  }

  function confirmRemovePhoto() {
    if (photoBusy) return;
    void confirm({
      title: 'Hapus foto profil?',
      message: 'Inisial nama Anda akan ditampilkan sebagai pengganti foto.',
      cancelLabel: 'Batal',
      confirmLabel: 'Hapus',
      destructive: true,
    }).then((accepted) => {
      if (accepted) void applyPhoto(null);
    });
  }

  async function saveName() {
    if (!profile || savingName) return;
    setNameError('');
    setNameSuccess('');
    if (!trimmedName) {
      setNameError('Nama tampilan tidak boleh kosong.');
      return;
    }
    setSavingName(true);
    try {
      const updated = await api<StaffProfile>('/profile', {
        method: 'PATCH',
        body: { displayName: trimmedName },
      });
      queryClient.setQueryData(['profile'], updated);
      setNameDraft(null);
      setNameSuccess('Nama tampilan berhasil disimpan.');
    } catch (error) {
      if (error instanceof ApiError && error.fields.displayName?.[0]) {
        setNameError(error.fields.displayName[0]);
      } else {
        setNameError(describe(error));
      }
    } finally {
      setSavingName(false);
    }
  }

  async function savePassword() {
    if (savingPassword) return;
    setPasswordError('');
    setPasswordFields({});
    setPasswordSuccess('');

    const nextFields: Record<string, string[]> = {};
    if (!currentPassword) {
      nextFields.currentPassword = ['Masukkan kata sandi saat ini.'];
    }
    if (newPassword.length < 6) {
      nextFields.newPassword = ['Kata sandi baru minimal 6 karakter.'];
    } else if (newPassword === currentPassword) {
      nextFields.newPassword = ['Gunakan kata sandi baru yang berbeda dari saat ini.'];
    }
    if (confirmPassword !== newPassword) {
      nextFields.confirmPassword = ['Konfirmasi kata sandi tidak sama.'];
    }
    if (Object.keys(nextFields).length > 0) {
      setPasswordFields(nextFields);
      return;
    }

    setSavingPassword(true);
    try {
      await api<void>('/profile/password', {
        method: 'POST',
        body: { currentPassword, newPassword },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSuccess('Kata sandi berhasil diperbarui. Sesi di perangkat lain telah keluar.');
    } catch (error) {
      if (error instanceof ApiError && Object.keys(error.fields).length > 0) {
        setPasswordFields(error.fields);
      } else {
        setPasswordError(describe(error));
      }
    } finally {
      setSavingPassword(false);
    }
  }

  async function leave() {
    if (leaving.current) return;
    leaving.current = true;
    setSigningOut(true);
    setSessionError('');
    try {
      await signOut();
    } catch (error) {
      setSessionError(describe(error));
    } finally {
      leaving.current = false;
      setSigningOut(false);
    }
  }

  function confirmSignOut() {
    if (signingOut) return;
    void confirm({
      title: 'Keluar dari aplikasi?',
      message: 'Masuk kembali untuk membuka data mahasiswa.',
      cancelLabel: 'Batal',
      confirmLabel: 'Keluar',
      destructive: true,
    }).then((accepted) => {
      if (accepted) void leave();
    });
  }

  return (
    <Screen narrow keyboard>
      <Heading back subtitle="Kelola identitas dan keamanan akun petugas">
        Profil
      </Heading>

      {profileQuery.isPending ? (
        <View style={{ gap: 16 }}>
          <Surface style={{ alignItems: 'center', gap: 14, paddingVertical: 24 }}>
            <SkeletonBlock width={92} height={92} radius={46} />
            <SkeletonBlock width={180} height={22} />
            <SkeletonBlock width={120} height={14} />
          </Surface>
          <Surface style={{ gap: 14 }}>
            <SkeletonBlock width="45%" height={18} />
            <SkeletonBlock height={50} radius={14} />
            <SkeletonBlock height={48} radius={24} />
          </Surface>
        </View>
      ) : profileQuery.isError || !profile ? (
        <Message
          error
          text={describe(profileQuery.error)}
          action={<Button label="Coba lagi" onPress={() => void profileQuery.refetch()} />}
        />
      ) : (
        <View style={{ gap: 16 }}>
          {/* Identity Hero Card */}
          <Reveal>
            <Surface style={styles.heroCard}>
              <View style={styles.avatarWrap}>
                <StoredProfileAvatar profile={profile} size={92} />
                <ApplePressable
                  accessibilityRole="button"
                  accessibilityLabel="Ubah foto profil"
                  onPress={() => void choosePhoto()}
                  disabled={photoBusy}
                  scaleTo={0.9}
                  style={styles.cameraTouch}
                  contentStyle={[
                    styles.cameraBadge,
                    {
                      backgroundColor: palette.primaryFill,
                      borderColor: palette.surface,
                    },
                  ]}
                >
                  <AppIcon name="photo-camera" size={16} color="#FFFFFF" />
                </ApplePressable>
              </View>

              <View style={styles.identityText}>
                <Copy kind="title" style={{ textAlign: 'center' }}>
                  {profile.displayName}
                </Copy>
                <Copy kind="caption" tone="secondary" style={{ textAlign: 'center' }}>
                  @{profile.username}
                </Copy>
                <Copy kind="fine" tone="secondary" style={{ textAlign: 'center', marginTop: 2 }}>
                  Terdaftar sejak {dateFormat.format(new Date(profile.createdAt))}
                </Copy>
              </View>

              <View style={styles.photoActions}>
                <Button
                  label={profile.photoRevision ? 'Ganti foto' : 'Tambah foto'}
                  variant="tonal"
                  icon="photo-camera"
                  busy={photoBusy}
                  onPress={() => void choosePhoto()}
                />
                {profile.photoRevision != null && (
                  <Button
                    label="Hapus foto"
                    variant="outline"
                    icon="delete-outline"
                    disabled={photoBusy}
                    onPress={confirmRemovePhoto}
                  />
                )}
              </View>

              {photoNotice && (
                <View style={{ alignSelf: 'stretch' }}>
                  <Message text={photoNotice.text} error={photoNotice.error} />
                </View>
              )}
            </Surface>
          </Reveal>

          {/* Informasi Profil Card */}
          <Reveal delay={40}>
            <Surface style={{ gap: 16 }}>
              <View style={{ gap: 2 }}>
                <Copy kind="heading">Informasi profil</Copy>
                <Copy kind="caption" tone="secondary">
                  Perbarui nama yang ditampilkan pada akun Anda.
                </Copy>
              </View>

              <Field
                label="Nama tampilan"
                icon="person"
                value={displayName}
                onChangeText={(text) => {
                  setNameDraft(text);
                  if (nameError) setNameError('');
                  if (nameSuccess) setNameSuccess('');
                }}
                placeholder="Mis. Bima Jovanta"
                maxLength={120}
                autoCapitalize="words"
                error={nameError || undefined}
              />

              <View
                style={[
                  styles.readonlyRow,
                  { backgroundColor: palette.surfaceSubtle, borderColor: palette.divider },
                ]}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Copy kind="captionStrong">Nama pengguna</Copy>
                  <Copy kind="body" tone="secondary">
                    @{profile.username}
                  </Copy>
                  <Copy kind="fine" tone="secondary">
                    Nama pengguna digunakan untuk masuk dan tidak dapat diubah.
                  </Copy>
                </View>
                <AppIcon name="lock-outline" size={18} tone="secondary" />
              </View>

              {!!nameSuccess && <Message text={nameSuccess} />}

              <Button
                label="Simpan nama"
                icon="check"
                busy={savingName}
                disabled={!canSaveName}
                onPress={() => void saveName()}
              />
            </Surface>
          </Reveal>

          {/* Keamanan & Kata Sandi Card */}
          <Reveal delay={80}>
            <Surface style={{ gap: 16 }}>
              <View style={{ gap: 2 }}>
                <Copy kind="heading">Keamanan & kata sandi</Copy>
                <Copy kind="caption" tone="secondary">
                  Minimal 6 karakter. Sesi pada perangkat lain akan keluar otomatis.
                </Copy>
              </View>

              <Field
                label="Kata sandi saat ini"
                icon="lock-outline"
                secure
                value={currentPassword}
                onChangeText={(text) => {
                  setCurrentPassword(text);
                  if (passwordFields.currentPassword) {
                    setPasswordFields((prev) => ({ ...prev, currentPassword: [] }));
                  }
                  if (passwordError) setPasswordError('');
                  if (passwordSuccess) setPasswordSuccess('');
                }}
                autoComplete="current-password"
                autoCapitalize="none"
                maxLength={128}
                error={passwordFields.currentPassword?.[0]}
              />

              <Field
                label="Kata sandi baru"
                icon="lock"
                secure
                value={newPassword}
                onChangeText={(text) => {
                  setNewPassword(text);
                  if (passwordFields.newPassword) {
                    setPasswordFields((prev) => ({ ...prev, newPassword: [] }));
                  }
                  if (passwordError) setPasswordError('');
                  if (passwordSuccess) setPasswordSuccess('');
                }}
                autoComplete="new-password"
                autoCapitalize="none"
                maxLength={128}
                error={passwordFields.newPassword?.[0]}
              />

              <Field
                label="Konfirmasi kata sandi baru"
                icon="verified-user"
                secure
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  if (passwordFields.confirmPassword) {
                    setPasswordFields((prev) => ({ ...prev, confirmPassword: [] }));
                  }
                  if (passwordError) setPasswordError('');
                  if (passwordSuccess) setPasswordSuccess('');
                }}
                autoComplete="new-password"
                autoCapitalize="none"
                maxLength={128}
                error={passwordFields.confirmPassword?.[0]}
              />

              {!!passwordError && <Message text={passwordError} error />}
              {!!passwordSuccess && <Message text={passwordSuccess} />}

              <Button
                label="Perbarui kata sandi"
                icon="key"
                busy={savingPassword}
                disabled={savingPassword}
                onPress={() => void savePassword()}
              />
            </Surface>
          </Reveal>

          {/* Preferensi & Sesi Card */}
          <Reveal delay={120}>
            <Surface style={{ gap: 16 }}>
              <View style={{ gap: 4 }}>
                <Copy kind="heading">Preferensi & sesi</Copy>
                <Copy kind="caption" tone="secondary">
                  Tema tampilan aplikasi
                </Copy>
              </View>

              <SegmentedControl
                options={appearanceOptions}
                value={mode}
                onChange={setMode}
                accessibilityLabel="Tema tampilan"
              />

              <View style={[styles.divider, { backgroundColor: palette.divider }]} />

              {!!sessionError && <Message text={sessionError} error />}

              <Button
                label="Keluar dari aplikasi"
                variant="danger"
                icon="logout"
                busy={signingOut}
                disabled={signingOut}
                onPress={confirmSignOut}
              />
            </Surface>
          </Reveal>
          <AndroidDownloadCard compact />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    alignItems: 'center',
    gap: 14,
    paddingVertical: 24,
  },
  avatarWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraTouch: {
    position: 'absolute',
    right: -10,
    bottom: -10,
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityText: {
    alignItems: 'center',
    gap: 2,
  },
  photoActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  readonlyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  divider: {
    height: 1,
  },
});
