import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import { AndroidDownloadCard } from '@/components/academic/android-download-card';
import { AppCredit } from '@/components/academic/app-credit';
import { Reveal } from '@/components/academic/motion';
import {
  Brand,
  Button,
  Copy,
  Field,
  Heading,
  IdentityPanel,
  Message,
  Screen,
  Surface,
} from '@/components/academic/ui';
import { ApiError, describe, request } from '@/lib/api';
import { useSession } from '@/lib/session';

export function AuthScreen({ mode }: { mode: 'login' | 'register' }) {
  const register = mode === 'register';
  const params = useLocalSearchParams<{ registered?: string; username?: string }>();
  const { signIn } = useSession();
  const [username, setUsername] = useState(params.username ?? '');
  const [password, setPassword] = useState('');
  const [invitationCode, setInvitationCode] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [error, setError] = useState<unknown>(null);

  async function submit() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    const normalized = username.trim().toLowerCase();
    try {
      if (register) {
        await request('/auth/register', {
          method: 'POST',
          body: { username: normalized, password, invitationCode: invitationCode.trim() },
        });
        router.replace({ pathname: '/masuk', params: { registered: '1', username: normalized } });
      } else {
        await signIn(normalized, password);
      }
    } catch (problem) {
      setError(problem);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const fields = error instanceof ApiError ? error.fields : {};

  return (
    <Screen narrow keyboard>
      {register && <Heading back backHref="/masuk">Daftar petugas</Heading>}
      <IdentityPanel style={{ paddingVertical: 26, gap: 18 }}>
        <Brand inverse compact={register} />
        <View style={{ gap: 8, maxWidth: 320 }}>
          {!register && (
            <Copy kind="hero" tone="onPanel">
              Masuk
            </Copy>
          )}
          <Copy kind="lead" tone="panelMuted">
            {register
              ? 'Gunakan kode undangan yang diberikan kepada Anda.'
              : 'Kelola data mahasiswa dan laporan akademik dalam satu tempat.'}
          </Copy>
        </View>
      </IdentityPanel>

      {params.registered === '1' && !register && (
        <Reveal>
          <Message success text="Akun sudah dibuat. Masuk untuk mulai mendata." />
        </Reveal>
      )}

      <Reveal delay={60}>
        <Surface style={{ padding: 20, gap: 16 }}>
          <Field
            label="Nama pengguna"
            icon="person-outline"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            placeholder="Masukkan nama pengguna"
            value={username}
            onChangeText={setUsername}
            error={fields.username?.[0]}
          />
          <Field
            label="Kata sandi"
            icon="lock-outline"
            autoCapitalize="none"
            autoComplete={register ? 'new-password' : 'current-password'}
            placeholder={register ? 'Minimal 6 karakter' : 'Masukkan kata sandi'}
            secure
            value={password}
            onChangeText={setPassword}
            error={fields.password?.[0]}
            returnKeyType={register ? 'next' : 'go'}
            onSubmitEditing={register ? undefined : () => void submit()}
          />
          {register && (
            <Field
              label="Kode undangan"
              icon="vpn-key"
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="Contoh: UBD-2026-XXXX"
              value={invitationCode}
              onChangeText={setInvitationCode}
              error={fields.invitationCode?.[0]}
            />
          )}
          {!!error && <Message text={describe(error)} error />}
          <View style={{ paddingTop: 4 }}>
            <Button
              label={register ? 'Buat akun' : 'Masuk'}
              icon={register ? 'person-add' : 'login'}
              onPress={() => void submit()}
              busy={busy}
              disabled={!username.trim() || !password || (register && !invitationCode.trim())}
            />
          </View>
        </Surface>
      </Reveal>

      {!register && (
        <Reveal delay={120} style={{ gap: 12 }}>
          <Button
            variant="outline"
            label="Daftar dengan undangan"
            icon="person-add"
            onPress={() => router.push('/daftar')}
          />
          <AndroidDownloadCard compact />
          <AppCredit />
        </Reveal>
      )}
    </Screen>
  );
}
