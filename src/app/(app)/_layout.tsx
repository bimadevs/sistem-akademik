import { Stack } from 'expo-router';
import { usePalette } from '@/components/academic/theme';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function PrivateLayout() {
  const palette = usePalette();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.canvas } }} />;
}
