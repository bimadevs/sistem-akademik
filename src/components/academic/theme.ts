import { useColorScheme } from 'react-native';

type Palette = {
  canvas: string; surface: string; ink: string; secondary: string; primary: string; onPrimary: string;
  selected: string; outline: string; divider: string; error: string; success: string;
};

const light: Palette = {
  canvas: '#FAF7F2', surface: '#FFFFFF', ink: '#251D20', secondary: '#62545A', primary: '#771E36',
  onPrimary: '#FFFFFF', selected: '#F3E2E8', outline: '#806A73', divider: '#E5D9DC',
  error: '#A32938', success: '#246448',
};
const dark: Palette = {
  canvas: '#171214', surface: '#231A1E', ink: '#F7EFF1', secondary: '#CEC0C5', primary: '#F2ADBF',
  onPrimary: '#421024', selected: '#492534', outline: '#A68C96', divider: '#49393F',
  error: '#FFB3BA', success: '#93D5B0',
};

export function usePalette() {
  return useColorScheme() === 'dark' ? dark : light;
}

export const type = {
  brand: { fontFamily: 'Inter_700Bold', fontSize: 32, lineHeight: 38 },
  title: { fontFamily: 'Inter_700Bold', fontSize: 26, lineHeight: 32 },
  heading: { fontFamily: 'Inter_600SemiBold', fontSize: 18, lineHeight: 24 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 24 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 20 },
  caption: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 16 },
  metric: { fontFamily: 'Inter_700Bold', fontSize: 36, lineHeight: 42 },
} as const;
