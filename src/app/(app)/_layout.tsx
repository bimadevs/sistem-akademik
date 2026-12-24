import { Stack } from 'expo-router';
import { usePalette } from '@/components/academic/theme';

export const unstable_settings = { anchor: '(tabs)' };

export default function PrivateLayout() {
  const palette = usePalette();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'ios_from_right',
        animationDuration: 280,
        contentStyle: { backgroundColor: palette.canvas },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      <Stack.Screen name="mahasiswa/tambah" options={{ animation: 'fade_from_bottom' }} />
      <Stack.Screen name="mahasiswa/[id]/ubah" options={{ animation: 'fade_from_bottom' }} />
    </Stack>
  );
}
