import { useQuery } from '@tanstack/react-query';
import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { router, Tabs, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react';
import {
  BackHandler,
  Keyboard,
  Platform,
  StyleSheet,
  ToastAndroid,
  View,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { ApplePressable } from '@/components/academic/motion';
import { StoredProfileAvatar } from '@/components/academic/student-avatar';
import { radii, useAppearance, useIsDark, usePalette } from '@/components/academic/theme';
import { AppIcon, Copy, type IconName } from '@/components/academic/ui';
import type { StaffProfile } from '@/lib/api';
import { useSession } from '@/lib/session';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const tabMeta: Record<string, { label: string; icon: IconName }> = {
  beranda: { label: 'Beranda', icon: 'home' },
  mahasiswa: { label: 'Mahasiswa', icon: 'groups' },
  laporan: { label: 'Laporan', icon: 'description' },
};

const appearanceMeta = {
  system: { icon: 'brightness-auto' as IconName, label: 'Tema otomatis mengikuti sistem. Ketuk untuk mode terang.' },
  light: { icon: 'light-mode' as IconName, label: 'Tema terang aktif. Ketuk untuk mode gelap.' },
  dark: { icon: 'dark-mode' as IconName, label: 'Tema gelap aktif. Ketuk untuk mengikuti sistem.' },
} as const;

function DockTabItem({
  label,
  icon,
  focused,
  horizontal,
  compactLabels,
  onPress,
}: {
  label: string;
  icon: IconName;
  focused: boolean;
  horizontal: boolean;
  compactLabels: boolean;
  onPress: () => void;
}) {
  const iconScale = useSharedValue(1);
  const iconY = useSharedValue(0);
  const wasFocused = useRef(focused);

  useEffect(() => {
    if (focused && !wasFocused.current) {
      iconScale.set(
        withSequence(
          withTiming(1.16, { duration: 110, reduceMotion: ReduceMotion.System }),
          withSpring(1, { damping: 14, stiffness: 280, reduceMotion: ReduceMotion.System }),
        ),
      );
      if (!horizontal) {
        iconY.set(
          withSequence(
            withTiming(-2.5, { duration: 110, reduceMotion: ReduceMotion.System }),
            withSpring(0, { damping: 16, stiffness: 280, reduceMotion: ReduceMotion.System }),
          ),
        );
      }
    }
    wasFocused.current = focused;
  }, [focused, horizontal, iconScale, iconY]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: iconY.value }, { scale: iconScale.value }],
  }));

  return (
    <ApplePressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      scaleTo={0.94}
      highlightTone="none"
      style={horizontal ? styles.dockTabWideWrap : { flex: 1 }}
      contentStyle={horizontal ? styles.dockItemWide : styles.dockItem}
    >
      <Animated.View style={iconAnimatedStyle}>
        <AppIcon name={icon} size={horizontal ? 20 : 22} tone={focused ? 'primary' : 'secondary'} />
      </Animated.View>
      <Copy
        kind={focused ? 'captionStrong' : horizontal ? 'captionStrong' : 'caption'}
        tone={focused ? 'primary' : 'secondary'}
        numberOfLines={!horizontal && compactLabels ? 2 : 1}
        style={{
          fontSize: horizontal ? 14 : compactLabels ? 11 : 12,
          lineHeight: horizontal ? 18 : compactLabels ? 13 : 15,
          textAlign: 'center',
        }}
      >
        {label}
      </Copy>
    </ApplePressable>
  );
}

function FloatingDock({ state, descriptors, emitter, navigateToTab, insets }: TabBarProps) {
  const palette = usePalette();
  const dark = useIsDark();
  const { mode, cycleMode } = useAppearance();
  const { api } = useSession();
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 600;
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [tabsWidth, setTabsWidth] = useState(0);
  const canGlass = Platform.OS === 'ios' && isGlassEffectAPIAvailable();
  const isWeb = Platform.OS === 'web';

  const profileQuery = useQuery({
    queryKey: ['profile'],
    enabled: wide,
    queryFn: ({ signal }) => api<StaffProfile>('/profile', { signal }),
  });

  const visibleRoutes = state.routes.filter((route) => route.name in tabMeta);
  const focusedKey = state.routes[state.index]?.key;
  const focusedIdx = Math.max(0, visibleRoutes.findIndex((route) => route.key === focusedKey));

  const dockGap = 4;
  const slotWidth =
    tabsWidth > 0 && visibleRoutes.length > 0
      ? (tabsWidth - dockGap * (visibleRoutes.length - 1)) / visibleRoutes.length
      : 0;

  const indicatorX = useSharedValue(0);
  const pillScaleX = useSharedValue(1);
  const dockMounted = useRef(false);

  useEffect(() => {
    if (slotWidth <= 0) return;
    const target = focusedIdx * (slotWidth + dockGap);
    if (!dockMounted.current) {
      indicatorX.set(target);
      dockMounted.current = true;
      return;
    }
    indicatorX.set(
      withSpring(target, {
        damping: 20,
        stiffness: 260,
        mass: 0.75,
        reduceMotion: ReduceMotion.System,
      }),
    );
    pillScaleX.set(
      withSequence(
        withTiming(1.05, { duration: 90, reduceMotion: ReduceMotion.System }),
        withSpring(1, { damping: 16, stiffness: 260, reduceMotion: ReduceMotion.System }),
      ),
    );
  }, [focusedIdx, slotWidth, indicatorX, pillScaleX]);

  useEffect(() => {
    if (wide) return;
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [wide]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }, { scaleX: pillScaleX.value }],
  }));

  if (!wide && keyboardVisible) return null;

  function navigateTo(route: TabBarProps['state']['routes'][number], focused: boolean) {
    const event = emitter.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });
    if (!focused && !event.defaultPrevented) {
      navigateToTab(route.key);
    }
  }

  const bottomOffset = wide ? Math.max(18, insets.bottom + 14) : Math.max(12, insets.bottom + 8);
  const compactLabels = fontScale > 1.3;
  const themeBtn = appearanceMeta[mode];

  const frostedBg = canGlass
    ? 'transparent'
    : isWeb
      ? dark
        ? 'rgba(23, 25, 29, 0.76)'
        : 'rgba(255, 255, 255, 0.78)'
      : palette.glass;
  const frostedBorder = isWeb
    ? dark
      ? 'rgba(255, 255, 255, 0.14)'
      : 'rgba(15, 23, 42, 0.10)'
    : palette.glassBorder;
  const webBlurStyle = isWeb
    ? ({
        backdropFilter: 'blur(22px) saturate(180%)',
        WebkitBackdropFilter: 'blur(22px) saturate(180%)',
      } as unknown as ViewStyle)
    : undefined;
  const activePillBg = dark ? 'rgba(41, 151, 255, 0.18)' : 'rgba(0, 102, 204, 0.11)';
  const activePillBorder = dark ? 'rgba(41, 151, 255, 0.30)' : 'rgba(0, 102, 204, 0.18)';

  const dockContent = (
    <View
      style={[
        wide ? styles.dockInnerWide : styles.dockInner,
        {
          backgroundColor: frostedBg,
          borderColor: frostedBorder,
          elevation: !canGlass ? (dark ? 14 : 10) : 0,
        },
        webBlurStyle,
      ]}
    >
      <View
        accessibilityRole="tablist"
        onLayout={(event) => {
          const w = event.nativeEvent.layout.width;
          if (w !== tabsWidth) setTabsWidth(w);
        }}
        style={wide ? styles.tabsRowWide : styles.tabsRow}
      >
        {slotWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.dockActivePill,
              {
                width: slotWidth,
                backgroundColor: activePillBg,
                borderColor: activePillBorder,
              },
              indicatorStyle,
            ]}
          />
        )}
        {visibleRoutes.map((route) => {
          const focused = focusedKey === route.key;
          const meta = tabMeta[route.name];
          const options = descriptors[route.key]?.options;
          const label = typeof options?.title === 'string' ? options.title : meta.label;
          return (
            <DockTabItem
              key={route.key}
              label={label}
              icon={meta.icon}
              focused={focused}
              horizontal={wide}
              compactLabels={compactLabels}
              onPress={() => navigateTo(route, focused)}
            />
          );
        })}
      </View>

      {wide && (
        <>
          <View
            accessible={false}
            style={[
              styles.divider,
              { backgroundColor: dark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.10)' },
            ]}
          />
          <View style={styles.actionsRow}>
            <ApplePressable
              accessibilityRole="button"
              accessibilityLabel={themeBtn.label}
              onPress={cycleMode}
              scaleTo={0.92}
              contentStyle={[
                styles.quickIconButton,
                {
                  backgroundColor: dark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.04)',
                  borderColor: dark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.08)',
                },
              ]}
              {...(isWeb ? ({ title: themeBtn.label } as object) : {})}
            >
              <AppIcon name={themeBtn.icon} size={20} tone={mode === 'system' ? 'ink' : 'primary'} />
            </ApplePressable>
            <ApplePressable
              accessibilityRole="button"
              accessibilityLabel="Buka profil petugas"
              onPress={() => router.push('/profil')}
              scaleTo={0.92}
              highlightTone="primary"
              contentStyle={styles.avatarButton}
              {...(isWeb ? ({ title: profileQuery.data?.displayName ?? 'Profil' } as object) : {})}
            >
              <StoredProfileAvatar profile={profileQuery.data} size={34} thumbnail />
            </ApplePressable>
          </View>
        </>
      )}
    </View>
  );

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dockWrap, { bottom: bottomOffset }]}
    >
      <View
        style={[
          wide ? styles.dockFrameWide : styles.dockFrame,
          {
            shadowColor: '#000000',
            shadowOpacity: dark ? 0.5 : 0.16,
            shadowRadius: wide ? 32 : 24,
            shadowOffset: { width: 0, height: wide ? 12 : 8 },
          },
        ]}
      >
        {canGlass ? (
          <GlassView
            glassEffectStyle="regular"
            colorScheme={dark ? 'dark' : 'light'}
            style={styles.glassShell}
          >
            {dockContent}
          </GlassView>
        ) : (
          dockContent
        )}
      </View>
    </View>
  );
}

const renderFloatingDock = (props: TabBarProps) => <FloatingDock {...props} />;

export default function TabLayout() {
  const lastBackPress = useRef(0);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return undefined;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (router.canGoBack()) return false;
        const now = Date.now();
        if (now - lastBackPress.current < 2000) {
          return false;
        }
        lastBackPress.current = now;
        ToastAndroid.show('Tekan sekali lagi untuk keluar', ToastAndroid.SHORT);
        return true;
      });
      return () => sub.remove();
    }, []),
  );

  return (
    <Tabs
      backBehavior="history"
      tabBar={renderFloatingDock}
      screenOptions={{
        headerShown: false,
        tabBarPosition: 'bottom',
        animation: 'shift',
      }}
    >
      <Tabs.Screen name="beranda" options={{ title: 'Beranda' }} />
      <Tabs.Screen name="mahasiswa" options={{ title: 'Mahasiswa' }} />
      <Tabs.Screen name="laporan" options={{ title: 'Laporan' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  dockWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    alignItems: 'center',
  },
  dockFrame: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radii.pill,
  },
  dockFrameWide: {
    alignSelf: 'center',
    borderRadius: radii.pill,
  },
  glassShell: {
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  dockInner: {
    padding: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  dockInnerWide: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tabsRowWide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dockActivePill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  dockTabWideWrap: {
    flex: 1,
    minWidth: 152,
  },
  dockItem: {
    minHeight: 52,
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dockItemWide: {
    height: 44,
    borderRadius: radii.pill,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  divider: {
    width: 1,
    height: 26,
    marginHorizontal: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 2,
  },
  quickIconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
