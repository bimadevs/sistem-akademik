import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { Image } from 'expo-image';
import { router, Tabs, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react';
import { BackHandler, Keyboard, Platform, StyleSheet, ToastAndroid, View, useWindowDimensions } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { ApplePressable } from '@/components/academic/motion';
import { radii, useIsDark, usePalette } from '@/components/academic/theme';
import { AppIcon, Copy, type IconName } from '@/components/academic/ui';

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const tabMeta: Record<string, { label: string; icon: IconName; activeIcon: IconName }> = {
  beranda: { label: 'Beranda', icon: 'home', activeIcon: 'home' },
  mahasiswa: { label: 'Mahasiswa', icon: 'groups', activeIcon: 'groups' },
  laporan: { label: 'Laporan', icon: 'description', activeIcon: 'description' },
};

function DockTabItem({
  label,
  icon,
  focused,
  compactLabels,
  onPress,
}: {
  label: string;
  icon: IconName;
  focused: boolean;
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
      iconY.set(
        withSequence(
          withTiming(-2.5, { duration: 110, reduceMotion: ReduceMotion.System }),
          withSpring(0, { damping: 16, stiffness: 280, reduceMotion: ReduceMotion.System }),
        ),
      );
    }
    wasFocused.current = focused;
  }, [focused, iconScale, iconY]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: iconY.value }, { scale: iconScale.value }],
  }));

  return (
    <ApplePressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      scaleTo={0.93}
      highlightTone="none"
      style={{ flex: 1 }}
      contentStyle={styles.dockItem}
    >
      <Animated.View style={iconAnimatedStyle}>
        <AppIcon name={icon} size={22} tone={focused ? 'primary' : 'secondary'} />
      </Animated.View>
      <Copy
        kind="captionStrong"
        tone={focused ? 'primary' : 'secondary'}
        numberOfLines={compactLabels ? 2 : 1}
        style={{
          fontSize: compactLabels ? 11 : 12,
          lineHeight: compactLabels ? 13 : 15,
          textAlign: 'center',
        }}
      >
        {label}
      </Copy>
    </ApplePressable>
  );
}

function RailTabItem({
  label,
  icon,
  focused,
  onPress,
}: {
  label: string;
  icon: IconName;
  focused: boolean;
  onPress: () => void;
}) {
  const iconScale = useSharedValue(1);
  const wasFocused = useRef(focused);

  useEffect(() => {
    if (focused && !wasFocused.current) {
      iconScale.set(
        withSequence(
          withTiming(1.14, { duration: 110, reduceMotion: ReduceMotion.System }),
          withSpring(1, { damping: 15, stiffness: 280, reduceMotion: ReduceMotion.System }),
        ),
      );
    }
    wasFocused.current = focused;
  }, [focused, iconScale]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.value }],
  }));

  return (
    <ApplePressable
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: focused }}
      onPress={onPress}
      scaleTo={0.96}
      highlightTone="none"
      contentStyle={styles.railItem}
    >
      <Animated.View style={iconAnimatedStyle}>
        <AppIcon name={icon} size={22} tone={focused ? 'primary' : 'secondary'} />
      </Animated.View>
      <Copy
        kind={focused ? 'label' : 'body'}
        tone={focused ? 'primary' : 'secondary'}
        numberOfLines={1}
        style={{ flex: 1, fontSize: 15, lineHeight: 20 }}
      >
        {label}
      </Copy>
    </ApplePressable>
  );
}

function FloatingDock({ state, descriptors, emitter, navigateToTab, insets }: TabBarProps) {
  const palette = usePalette();
  const dark = useIsDark();
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 600;
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [dockWidth, setDockWidth] = useState(0);
  const canGlass = Platform.OS === 'ios' && isGlassEffectAPIAvailable();

  const visibleRoutes = state.routes.filter((route) => route.name in tabMeta);
  const focusedKey = state.routes[state.index]?.key;
  const focusedIdx = Math.max(0, visibleRoutes.findIndex((route) => route.key === focusedKey));

  const dockPad = 5;
  const dockGap = 4;
  const slotWidth =
    dockWidth > 0 && visibleRoutes.length > 0
      ? (dockWidth - dockPad * 2 - dockGap * (visibleRoutes.length - 1)) / visibleRoutes.length
      : 0;

  const indicatorX = useSharedValue(0);
  const pillScaleX = useSharedValue(1);
  const dockMounted = useRef(false);

  const railY = useSharedValue(0);
  const railMounted = useRef(false);

  useEffect(() => {
    if (wide || slotWidth <= 0) return;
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
        withTiming(1.06, { duration: 90, reduceMotion: ReduceMotion.System }),
        withSpring(1, { damping: 16, stiffness: 260, reduceMotion: ReduceMotion.System }),
      ),
    );
  }, [focusedIdx, slotWidth, wide, indicatorX, pillScaleX]);

  useEffect(() => {
    if (!wide) return;
    const target = focusedIdx * 54; // 48dp railItem height + 6dp gap
    if (!railMounted.current) {
      railY.set(target);
      railMounted.current = true;
      return;
    }
    railY.set(
      withSpring(target, {
        damping: 21,
        stiffness: 270,
        mass: 0.75,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [focusedIdx, wide, railY]);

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

  const railIndicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: railY.value }],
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

  if (wide) {
    return (
      <View
        style={[
          styles.rail,
          {
            backgroundColor: palette.surface,
            borderRightColor: palette.divider,
            paddingTop: Math.max(20, insets.top + 12),
            paddingBottom: Math.max(20, insets.bottom + 12),
          },
        ]}
      >
        <View style={styles.railBrand}>
          <View
            style={{
              padding: 6,
              borderRadius: 12,
              backgroundColor: '#FFFFFF',
              borderWidth: 1,
              borderColor: palette.divider,
            }}
          >
            <Image
              source={require('@/assets/images/ubd-emblem.png')}
              style={{ width: 28, height: 28 }}
              contentFit="contain"
              accessible={false}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Copy kind="captionStrong" numberOfLines={1}>
              Akademik
            </Copy>
            <Copy kind="fine" tone="secondary" numberOfLines={1}>
              UBD
            </Copy>
          </View>
        </View>
        <View accessibilityRole="tablist" style={{ gap: 6 }}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.railActivePill,
              {
                backgroundColor: palette.primarySoft,
                borderColor: dark ? 'rgba(41,151,255,0.28)' : 'rgba(0,102,204,0.16)',
              },
              railIndicatorStyle,
            ]}
          />
          {visibleRoutes.map((route) => {
            const focused = focusedKey === route.key;
            const meta = tabMeta[route.name];
            const options = descriptors[route.key]?.options;
            const label = typeof options?.title === 'string' ? options.title : meta.label;
            return (
              <RailTabItem
                key={route.key}
                label={label}
                icon={focused ? meta.activeIcon : meta.icon}
                focused={focused}
                onPress={() => navigateTo(route, focused)}
              />
            );
          })}
        </View>
      </View>
    );
  }

  const bottomOffset = Math.max(12, insets.bottom + 8);
  const compactLabels = fontScale > 1.3;
  const dockContent = (
    <View
      accessibilityRole="tablist"
      onLayout={(event) => {
        const w = event.nativeEvent.layout.width;
        if (w !== dockWidth) setDockWidth(w);
      }}
      style={[
        styles.dockInner,
        {
          backgroundColor: canGlass ? 'transparent' : palette.glass,
          borderColor: palette.glassBorder,
          elevation: !canGlass ? (dark ? 14 : 10) : 0,
        },
      ]}
    >
      {slotWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.dockActivePill,
            {
              width: slotWidth,
              backgroundColor: palette.primarySoft,
              borderColor: dark ? 'rgba(41,151,255,0.28)' : 'rgba(0,102,204,0.16)',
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
            icon={focused ? meta.activeIcon : meta.icon}
            focused={focused}
            compactLabels={compactLabels}
            onPress={() => navigateTo(route, focused)}
          />
        );
      })}
    </View>
  );

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dockWrap, { bottom: bottomOffset }]}
    >
      <View
        style={[
          styles.dockFrame,
          {
            shadowColor: '#000000',
            shadowOpacity: dark ? 0.5 : 0.14,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 8 },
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
  const { width } = useWindowDimensions();
  const wide = width >= 600;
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
        tabBarPosition: wide ? 'left' : 'bottom',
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
  glassShell: {
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  dockInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5,
    gap: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  dockActivePill: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    left: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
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
  rail: {
    width: 212,
    borderRightWidth: 1,
    paddingHorizontal: 14,
    gap: 24,
  },
  railBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 8,
  },
  railActivePill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 48,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  railItem: {
    height: 48,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
});
