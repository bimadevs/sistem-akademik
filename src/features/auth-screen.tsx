import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';

import { AppCredit } from '@/components/academic/app-credit';
import { Brand, Button, Copy, Field, Heading, IdentityPanel, Message, Screen, Surface } from '@/components/academic/ui';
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
      {register && <Heading back>Daftar petugas</Heading>}
      <IdentityPanel>
        <Brand inverse />
        {!register && <Copy kind="brand" tone="onPanel">Masuk</Copy>}
        <Copy tone="panelMuted">{register ? 'Gunakan kode undangan yang diberikan kepada Anda.' : 'Kelola data mahasiswa dan laporan akademik.'}</Copy>
      </IdentityPanel>
      {params.registered === '1' && !register && <Message text="Akun sudah dibuat. Masuk untuk mulai mendata." />}
      <Surface>
        <Field label="Nama pengguna" autoCapitalize="none" autoCorrect={false} autoComplete="username"
          value={username} onChangeText={setUsername} error={fields.username?.[0]} />
        <Field label="Kata sandi" autoCapitalize="none" autoComplete={register ? 'new-password' : 'current-password'}
          secure value={password} onChangeText={setPassword} error={fields.password?.[0]}
          returnKeyType={register ? 'next' : 'go'} onSubmitEditing={register ? undefined : () => void submit()} />
        {register && <Field label="Kode undangan" autoCapitalize="none" autoCorrect={false} value={invitationCode}
          onChangeText={setInvitationCode} error={fields.invitationCode?.[0]} />}
        {!!error && <Message text={describe(error)} error />}
        <Button label={register ? 'Buat akun' : 'Masuk'} icon={register ? 'person-add' : 'login'} onPress={() => void submit()} busy={busy}
          disabled={!username.trim() || !password || (register && !invitationCode.trim())} />
      </Surface>
      {!register && <Button variant="outline" label="Daftar dengan undangan" onPress={() => router.push('/daftar')} />}
      {!register && <AppCredit />}
    </Screen>
  );
}
