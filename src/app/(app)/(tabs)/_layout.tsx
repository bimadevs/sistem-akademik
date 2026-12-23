import { Tabs } from 'expo-router';
import { View, useWindowDimensions } from 'react-native';
import { usePalette } from '@/components/academic/theme';
import { AppIcon, type IconName } from '@/components/academic/ui';

export const unstable_settings = { initialRouteName: 'beranda' };

export default function TabLayout() {
  const palette = usePalette();
  const wide = useWindowDimensions().width >= 600;
  function icon(focused: boolean, name: IconName) {
    return (
      <View style={{ borderRadius: 20, minWidth: 48, minHeight: 28, alignItems: 'center', justifyContent: 'center',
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
      tabBarStyle: { backgroundColor: palette.surface, borderColor: palette.divider },
      tabBarLabelStyle: { fontFamily: 'Inter_600SemiBold', fontSize: 12 },
    }}>
      <Tabs.Screen name="beranda" options={{ title: 'Beranda', tabBarIcon: ({ focused }) => icon(focused, focused ? 'home' : 'home-filled') }} />
      <Tabs.Screen name="mahasiswa" options={{ title: 'Mahasiswa', tabBarIcon: ({ focused }) => icon(focused, 'groups') }} />
      <Tabs.Screen name="laporan" options={{ title: 'Laporan', tabBarIcon: ({ focused }) => icon(focused, 'description') }} />
    </Tabs>
  );
}
