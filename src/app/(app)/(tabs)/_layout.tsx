import { Tabs } from 'expo-router';
import { View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { usePalette } from '@/components/academic/theme';
import { AppIcon, type IconName } from '@/components/academic/ui';

export const unstable_settings = { initialRouteName: 'beranda' };

export default function TabLayout() {
  const palette = usePalette();
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 600;
  function icon(focused: boolean, name: IconName) {
    return (
      <View style={{ borderRadius: 18, minWidth: 60, minHeight: 30, alignItems: 'center', justifyContent: 'center',
        backgroundColor: focused ? palette.selected : 'transparent' }}>
        <AppIcon name={name} tone={focused ? 'primary' : 'secondary'} />
      </View>
    );
  }
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarPosition: wide ? 'left' : 'bottom',
      tabBarVariant: wide ? 'material' : 'uikit',
      tabBarActiveTintColor: palette.primary, tabBarInactiveTintColor: palette.secondary,
      tabBarActiveBackgroundColor: 'transparent',
      tabBarStyle: {
        backgroundColor: palette.surface, borderColor: palette.divider,
        height: wide ? undefined : 60 + Math.max(0, fontScale - 1) * 18 + insets.bottom,
      },
      tabBarItemStyle: { minHeight: 48 },
      animation: 'none',
      tabBarLabelStyle: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
    }}>
      <Tabs.Screen name="beranda" options={{ title: 'Beranda', tabBarIcon: ({ focused }) => icon(focused, focused ? 'home' : 'home-filled') }} />
      <Tabs.Screen name="mahasiswa" options={{ title: 'Mahasiswa', tabBarIcon: ({ focused }) => icon(focused, 'groups') }} />
      <Tabs.Screen name="laporan" options={{ title: 'Laporan', tabBarIcon: ({ focused }) => icon(focused, 'description') }} />
    </Tabs>
  );
}
