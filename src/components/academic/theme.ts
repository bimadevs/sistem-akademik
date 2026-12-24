import { useColorScheme } from 'react-native';

type Palette = {
  canvas: string; surface: string; ink: string; secondary: string; primary: string; onPrimary: string;
  panel: string; onPanel: string; panelMuted: string;
  selected: string; outline: string; divider: string; error: string; success: string;
};

const light: Palette = {
  canvas: '#F6F3F5', surface: '#FFFFFF', ink: '#24191F', secondary: '#64535D', primary: '#662440',
  onPrimary: '#FFFFFF', panel: '#48182E', onPanel: '#FFF7FB', panelMuted: '#EDD1DF',
  selected: '#F1E4EB', outline: '#89737E', divider: '#E8DDE3',
  error: '#A02C42', success: '#21634C',
};
const dark: Palette = {
  canvas: '#171216', surface: '#231A21', ink: '#F9EFF5', secondary: '#D3BEC9', primary: '#F0AFCB',
  onPrimary: '#41122A', panel: '#39192B', onPanel: '#FFF7FB', panelMuted: '#EDD1DF',
  selected: '#442839', outline: '#A48B98', divider: '#473541',
  error: '#FFB4C3', success: '#95D9B7',
};

export function usePalette() {
  return useColorScheme() === 'dark' ? dark : light;
}

export const type = {
  brand: { fontFamily: 'Inter_700Bold', fontSize: 36, lineHeight: 42, letterSpacing: -1.1 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 30, lineHeight: 36, letterSpacing: -0.8 },
  heading: { fontFamily: 'Inter_600SemiBold', fontSize: 19, lineHeight: 25 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 24 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: 'Inter_500Medium', fontSize: 13, lineHeight: 19 },
  metric: { fontFamily: 'Inter_700Bold', fontSize: 44, lineHeight: 50, letterSpacing: -1.2 },
} as const;
