import Head from 'expo-router/head';
import { Platform } from 'react-native';

export function PageTitle({ title }: { title?: string }) {
  if (Platform.OS !== 'web') return null;
  const text = title ? `${title} — Akademik UBD` : 'Akademik UBD';
  return (
    <Head>
      <title>{text}</title>
    </Head>
  );
}
