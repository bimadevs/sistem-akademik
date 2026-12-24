import * as SecureStore from 'expo-secure-store';
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import { Platform, useColorScheme } from 'react-native';

export type AppearanceMode = 'system' | 'light' | 'dark';

export type Palette = {
  canvas: string;
  surface: string;
  surfaceSubtle: string;
  surfaceMuted: string;
  ink: string;
  secondary: string;
  primary: string;
  primaryFill: string;
  primaryFocus: string;
  primarySoft: string;
  onPrimary: string;
  panel: string;
  panelElevated: string;
  panelSubtle: string;
  panelDeep: string;
  onPanel: string;
  panelMuted: string;
  panelAction: string;
  panelBorder: string;
  idCard: string;
  idCardElevated: string;
  idCardInk: string;
  idCardMuted: string;
  idCardBorder: string;
  idCardAction: string;
  selected: string;
  outline: string;
  divider: string;
  glass: string;
  glassBorder: string;
  error: string;
  errorSoft: string;
  success: string;
  successSoft: string;
  chart: readonly string[];
};

export type ColorTone = {
  [K in keyof Palette]: Palette[K] extends string ? K : never;
}[keyof Palette];

const light: Palette = {
  canvas: '#F1F3F7',
  surface: '#FFFFFF',
  surfaceSubtle: '#F6F8FB',
  surfaceMuted: '#E8ECF2',
  ink: '#1C2026',
  secondary: '#5C6470',
  primary: '#0066CC',
  primaryFill: '#0066CC',
  primaryFocus: '#0071E3',
  primarySoft: '#E6F0FB',
  onPrimary: '#FFFFFF',
  panel: '#E9EFF7',
  panelElevated: 'rgba(255,255,255,0.82)',
  panelSubtle: '#DFEAFA',
  panelDeep: '#DCE6F5',
  onPanel: '#1C2026',
  panelMuted: '#4D5868',
  panelAction: '#0066CC',
  panelBorder: 'rgba(28,32,38,0.10)',
  idCard: '#1E2636',
  idCardElevated: '#273145',
  idCardInk: '#FFFFFF',
  idCardMuted: '#C5D0E0',
  idCardBorder: 'rgba(255,255,255,0.14)',
  idCardAction: '#4DA3FF',
  selected: '#E6F0FB',
  outline: '#949CA8',
  divider: '#E2E6EE',
  glass: 'rgba(255,255,255,0.96)',
  glassBorder: 'rgba(28,32,38,0.10)',
  error: '#C92A2A',
  errorSoft: '#FCEAEA',
  success: '#1B7A43',
  successSoft: '#E8F6EE',
  chart: ['#0066CC', '#334155', '#5E5CE6', '#2B9ED8', '#64748B', '#0071E3'],
};

const dark: Palette = {
  canvas: '#0B0C0E',
  surface: '#17191D',
  surfaceSubtle: '#1F2228',
  surfaceMuted: '#272B33',
  ink: '#F3F5F8',
  secondary: '#9AA2B0',
  primary: '#2997FF',
  primaryFill: '#0071E3',
  primaryFocus: '#2997FF',
  primarySoft: 'rgba(41,151,255,0.16)',
  onPrimary: '#FFFFFF',
  panel: '#15181E',
  panelElevated: 'rgba(34,38,46,0.88)',
  panelSubtle: '#182232',
  panelDeep: '#0B0C0E',
  onPanel: '#FFFFFF',
  panelMuted: '#B8C0CC',
  panelAction: '#2997FF',
  panelBorder: 'rgba(255,255,255,0.11)',
  idCard: '#161A22',
  idCardElevated: '#1F2530',
  idCardInk: '#FFFFFF',
  idCardMuted: '#B8C0CC',
  idCardBorder: 'rgba(255,255,255,0.13)',
  idCardAction: '#2997FF',
  selected: 'rgba(41,151,255,0.18)',
  outline: '#565C68',
  divider: '#262A32',
  glass: 'rgba(23,25,29,0.96)',
  glassBorder: 'rgba(255,255,255,0.11)',
  error: '#FF6961',
  errorSoft: 'rgba(255,105,97,0.16)',
  success: '#30D158',
  successSoft: 'rgba(48,209,88,0.16)',
  chart: ['#2997FF', '#F5F5F7', '#5E5CE6', '#64D2FF', '#A1A1A6', '#0071E3'],
};

const STORAGE_KEY = 'ubd.ui.appearance';

type AppearanceContextValue = {
  mode: AppearanceMode;
  resolved: 'light' | 'dark';
  setMode: (mode: AppearanceMode) => void;
  cycleMode: () => void;
};

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

function isMode(value: string | null | undefined): value is AppearanceMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function AppearanceProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<AppearanceMode>('system');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const stored =
          Platform.OS === 'web'
            ? typeof window !== 'undefined'
              ? window.localStorage.getItem(STORAGE_KEY)
              : null
            : await SecureStore.getItemAsync(STORAGE_KEY);
        if (active && isMode(stored)) setModeState(stored);
      } catch {
        // Ignore storage read errors and fall back to system scheme.
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((next: AppearanceMode) => {
    setModeState(next);
    void (async () => {
      try {
        if (Platform.OS === 'web') {
          if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, next);
        } else {
          await SecureStore.setItemAsync(STORAGE_KEY, next);
        }
      } catch {
        // Ignore storage write errors so the active session keeps updating.
      }
    })();
  }, []);

  const cycleMode = useCallback(() => {
    setMode(mode === 'system' ? 'light' : mode === 'light' ? 'dark' : 'system');
  }, [mode, setMode]);

  const resolved: 'light' | 'dark' =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  const value = useMemo<AppearanceContextValue>(
    () => ({ mode, resolved, setMode, cycleMode }),
    [mode, resolved, setMode, cycleMode],
  );

  return createElement(AppearanceContext.Provider, { value }, children);
}

export function useAppearance(): AppearanceContextValue {
  const context = useContext(AppearanceContext);
  const systemScheme = useColorScheme();
  if (context) return context;
  return {
    mode: 'system',
    resolved: systemScheme === 'dark' ? 'dark' : 'light',
    setMode: () => undefined,
    cycleMode: () => undefined,
  };
}

export function useIsDark(): boolean {
  return useAppearance().resolved === 'dark';
}

export function usePalette(): Palette {
  return useIsDark() ? dark : light;
}

export const radii = {
  none: 0,
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 9999,
} as const;

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
} as const;

/** Apple-tight type ladder (300 / 400 / 600 / 700; weight 500 deliberately omitted). */
export const type = {
  hero: { fontFamily: 'Inter_600SemiBold', fontSize: 36, lineHeight: 40, letterSpacing: -0.9 },
  brand: { fontFamily: 'Inter_600SemiBold', fontSize: 32, lineHeight: 36, letterSpacing: -0.8 },
  title: { fontFamily: 'Inter_600SemiBold', fontSize: 28, lineHeight: 33, letterSpacing: -0.65 },
  lead: { fontFamily: 'Inter_300Light', fontSize: 20, lineHeight: 28, letterSpacing: -0.2 },
  heading: { fontFamily: 'Inter_600SemiBold', fontSize: 20, lineHeight: 25, letterSpacing: -0.35 },
  bodyStrong: { fontFamily: 'Inter_600SemiBold', fontSize: 17, lineHeight: 22, letterSpacing: -0.37 },
  body: { fontFamily: 'Inter_400Regular', fontSize: 17, lineHeight: 24.5, letterSpacing: -0.37 },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 15, lineHeight: 20, letterSpacing: -0.24 },
  caption: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 19, letterSpacing: -0.22 },
  captionStrong: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 18, letterSpacing: -0.22 },
  fine: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 16, letterSpacing: -0.12 },
  metric: { fontFamily: 'Inter_600SemiBold', fontSize: 44, lineHeight: 48, letterSpacing: -1.3 },
  metricMd: { fontFamily: 'Inter_600SemiBold', fontSize: 28, lineHeight: 32, letterSpacing: -0.8 },
} as const;
