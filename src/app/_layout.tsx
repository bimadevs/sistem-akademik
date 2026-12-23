import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router, useRootNavigationState, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { useColorScheme } from 'react-native';

import { Button, Loading, Message, Screen } from '@/components/academic/ui';
import { usePalette } from '@/components/academic/theme';
import { SessionProvider, useSession } from '@/lib/session';

const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 15000 } } });
export const unstable_settings = { initialRouteName: 'index' };

function Navigation() {
  const { state, issue, retry } = useSession();
  const palette = usePalette();
  const dark = useColorScheme() === 'dark';
  const base = dark ? DarkTheme : DefaultTheme;
  const navigationReady = !!useRootNavigationState()?.key;
  const segments = useSegments();
  const segment = segments[0];
  const leaf = segments.at(-1);
  const previousState = useRef(state);
  useEffect(() => {
    if (!navigationReady) return;
    const previous = previousState.current;
    previousState.current = state;
    if (state === 'member' && (previous === 'guest' || !segment || segment === 'masuk' || segment === 'daftar' || leaf?.startsWith('('))) {
      router.replace('/beranda');
    } else if (state === 'guest' && (previous === 'member' || segment === '(app)')) {
      router.replace('/masuk');
    }
  }, [leaf, navigationReady, segment, state]);
  if (state === 'checking' || state === 'unavailable') {
    return <Screen>{state === 'checking' ? <Loading /> :
      <Message text={issue} error action={<Button label="Coba lagi" onPress={() => void retry()} />} />}</Screen>;
  }
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, primary: palette.primary, background: palette.canvas, card: palette.surface, text: palette.ink, border: palette.divider } }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.canvas } }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={state === 'guest'}>
          <Stack.Screen name="masuk" />
          <Stack.Screen name="daftar" />
        </Stack.Protected>
        <Stack.Protected guard={state === 'member'}>
          <Stack.Screen name="(app)" />
        </Stack.Protected>
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  const [fonts, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });
  if (!fonts && !error) return <Screen><Loading /></Screen>;
  return <QueryClientProvider client={client}><SessionProvider><Navigation /></SessionProvider></QueryClientProvider>;
}
