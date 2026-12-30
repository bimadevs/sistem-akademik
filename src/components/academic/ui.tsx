import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ComponentRef,
  type PropsWithChildren,
  type ReactNode,
  type Ref,
} from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApplePressable } from './motion';
import { radii, type, useIsDark, usePalette, type ColorTone } from './theme';

export type IconName = ComponentProps<typeof MaterialIcons>['name'];

const panelEntrance = FadeIn.duration(220)
  .easing(Easing.out(Easing.cubic))
  .reduceMotion(ReduceMotion.System);
const panelStillDark = require('@/assets/images/academic-banner-still.png');
const panelStillLight = require('@/assets/images/academic-banner-light-still.png');
const bgTextureDark = require('@/assets/images/bg-texture-dark.png');
const bgTextureLight = require('@/assets/images/bg-texture-light.png');

export function IdentityPanel({
  children,
  artwork,
  animate = false,
  artworkKey,
  onArtworkError,
  style,
}: PropsWithChildren<{
  artwork?: number;
  animate?: boolean;
  artworkKey?: string | number;
  onArtworkError?: () => void;
  style?: StyleProp<ViewStyle>;
}>) {
  const palette = usePalette();
  const dark = useIsDark();
  const resolvedArtwork = artwork ?? (dark ? panelStillDark : panelStillLight);
  return (
    <Animated.View
      entering={panelEntrance}
      style={[
        styles.identityPanel,
        {
          backgroundColor: palette.panel,
          borderColor: palette.panelBorder,
          shadowColor: '#0F172A',
          shadowOpacity: dark ? 0 : 0.06,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 4 },
          elevation: dark ? 0 : 2,
        },
        style,
      ]}
    >
      <Image
        key={artworkKey ?? (dark ? 'panel-d' : 'panel-l')}
        source={resolvedArtwork}
        style={styles.panelArtwork}
        contentFit="cover"
        contentPosition="right center"
        accessible={false}
        enableLiveTextInteraction={false}
        autoplay={animate}
        onError={onArtworkError}
      />
      {children}
    </Animated.View>
  );
}

export function Surface({
  children,
  variant = 'default',
  style,
}: PropsWithChildren<{
  variant?: 'default' | 'subtle' | 'obsidian';
  style?: StyleProp<ViewStyle>;
}>) {
  const palette = usePalette();
  const dark = useIsDark();
  const backgroundColor =
    variant === 'obsidian'
      ? palette.panel
      : variant === 'subtle'
        ? palette.surfaceSubtle
        : palette.surface;
  const borderColor = variant === 'obsidian' ? palette.panelBorder : palette.divider;
  const lightElevation: ViewStyle | undefined =
    variant === 'default' && !dark
      ? {
          shadowColor: '#0F172A',
          shadowOpacity: 0.04,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 2 },
          elevation: 1,
        }
      : undefined;
  return (
    <View style={[styles.surface, { backgroundColor, borderColor }, lightElevation, style]}>
      {children}
    </View>
  );
}

export function Copy({
  children,
  kind = 'body',
  tone = 'ink',
  style,
  numberOfLines,
  adjustsFontSizeToFit,
  minimumFontScale,
}: PropsWithChildren<{
  kind?: keyof typeof type;
  tone?: ColorTone;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  adjustsFontSizeToFit?: boolean;
  minimumFontScale?: number;
}>) {
  const palette = usePalette();
  return (
    <Text
      numberOfLines={numberOfLines}
      adjustsFontSizeToFit={adjustsFontSizeToFit}
      minimumFontScale={minimumFontScale}
      style={[type[kind], { color: palette[tone] }, style]}
    >
      {children}
    </Text>
  );
}

export function AppIcon({
  name,
  size = 22,
  tone = 'primary',
  color,
}: {
  name: IconName;
  size?: number;
  tone?: ColorTone;
  color?: string;
}) {
  const palette = usePalette();
  return (
    <MaterialIcons
      name={name}
      size={size}
      color={color ?? palette[tone]}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

export function IconButton({
  name,
  label,
  onPress,
  inverse = false,
  tone,
  disabled = false,
}: {
  name: IconName;
  label: string;
  onPress: () => void;
  inverse?: boolean;
  tone?: ColorTone;
  disabled?: boolean;
}) {
  const palette = usePalette();
  const bg = inverse ? palette.panelElevated : palette.surface;
  const border = inverse ? palette.panelBorder : palette.divider;
  const iconTone: ColorTone = tone ?? (inverse ? 'onPanel' : 'ink');
  return (
    <ApplePressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      scaleTo={0.92}
      contentStyle={[
        styles.iconButton,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : 1 },
      ]}
    >
      <AppIcon name={name} size={22} tone={iconTone} />
    </ApplePressable>
  );
}

export function Button({
  label,
  onPress,
  busy,
  disabled,
  variant = 'primary',
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'tonal' | 'outline' | 'pearl' | 'dark' | 'danger';
  icon?: IconName;
  style?: StyleProp<ViewStyle>;
}) {
  const palette = usePalette();
  const isDisabled = !!(disabled || busy);

  let backgroundColor = palette.primaryFill;
  let borderColor = palette.primaryFill;
  let foreground: ColorTone = 'onPrimary';
  let borderRadius: number = radii.pill;

  if (variant === 'tonal') {
    backgroundColor = palette.primarySoft;
    borderColor = 'transparent';
    foreground = 'primary';
  } else if (variant === 'outline') {
    backgroundColor = palette.surface;
    borderColor = palette.primary;
    foreground = 'primary';
  } else if (variant === 'pearl') {
    backgroundColor = palette.surfaceSubtle;
    borderColor = palette.divider;
    foreground = 'ink';
  } else if (variant === 'dark') {
    backgroundColor = palette.panel;
    borderColor = palette.panelBorder;
    foreground = 'onPanel';
    borderRadius = radii.sm;
  } else if (variant === 'danger') {
    backgroundColor = palette.error;
    borderColor = palette.error;
    foreground = 'onPrimary';
  }

  return (
    <ApplePressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: !!busy }}
      disabled={isDisabled}
      onPress={onPress}
      scaleTo={0.95}
      highlightTone={
        variant === 'primary' || variant === 'dark' || variant === 'danger' ? 'light' : 'primary'
      }
      style={style}
      contentStyle={[
        styles.button,
        {
          backgroundColor,
          borderColor,
          borderRadius,
          opacity: disabled ? 0.45 : busy ? 0.8 : 1,
        },
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={palette[foreground]} />
      ) : (
        icon && <AppIcon name={icon} size={19} tone={foreground} />
      )}
      <Copy kind="label" tone={foreground} style={{ textAlign: 'center', flexShrink: 1 }}>
        {label}
      </Copy>
    </ApplePressable>
  );
}

export function Field({
  label,
  error,
  secure,
  icon,
  inputRef,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & {
  label: string;
  error?: string;
  secure?: boolean;
  icon?: IconName;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
}) {
  const palette = usePalette();
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const borderColor = error
    ? palette.error
    : focused
      ? palette.primaryFocus
      : palette.outline;

  return (
    <View style={{ gap: 8 }}>
      <Copy kind="captionStrong" tone={error ? 'error' : 'ink'}>
        {label}
      </Copy>
      <View
        style={[
          styles.field,
          {
            backgroundColor: palette.surface,
            borderColor,
            borderWidth: focused ? 2 : 1,
            paddingHorizontal: focused ? 13 : 14,
          },
        ]}
      >
        {icon && (
          <AppIcon
            name={icon}
            size={20}
            tone={error ? 'error' : focused ? 'primary' : 'secondary'}
          />
        )}
        <TextInput
          {...props}
          ref={inputRef}
          accessibilityLabel={label}
          placeholderTextColor={palette.secondary}
          selectionColor={palette.primaryFocus}
          secureTextEntry={secure && !visible}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[
            type.body,
            {
              flex: 1,
              minWidth: 0,
              color: palette.ink,
              minHeight: 48,
              paddingVertical: 10,
            },
          ]}
        />
        {secure && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            onPress={() => setVisible(!visible)}
            style={styles.inlineIconBtn}
          >
            <AppIcon
              name={visible ? 'visibility-off' : 'visibility'}
              size={20}
              tone="secondary"
            />
          </Pressable>
        )}
      </View>
      {error && (
        <Copy kind="caption" tone="error">
          {error}
        </Copy>
      )}
    </View>
  );
}

export function SearchPill({
  value,
  onChangeText,
  placeholder = 'Cari nama atau NIM',
  accessibilityLabel = 'Cari mahasiswa',
  inputRef,
  maxLength = 120,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  maxLength?: number;
}) {
  const palette = usePalette();
  const [focused, setFocused] = useState(false);

  return (
    <View
      style={[
        styles.searchPill,
        {
          backgroundColor: palette.surface,
          borderColor: focused ? palette.primaryFocus : palette.divider,
          borderWidth: focused ? 2 : 1,
          paddingLeft: focused ? 17 : 18,
          paddingRight: focused ? 5 : 6,
        },
      ]}
    >
      <AppIcon name="search" size={20} tone={focused ? 'primary' : 'secondary'} />
      <TextInput
        ref={inputRef}
        accessibilityLabel={accessibilityLabel}
        placeholder={placeholder}
        placeholderTextColor={palette.secondary}
        selectionColor={palette.primaryFocus}
        value={value}
        onChangeText={onChangeText}
        maxLength={maxLength}
        autoCorrect={false}
        returnKeyType="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[
          type.body,
          {
            flex: 1,
            minWidth: 0,
            color: palette.ink,
            minHeight: 48,
            paddingVertical: 10,
          },
        ]}
      />
      {value.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Hapus pencarian"
          onPress={() => onChangeText('')}
          style={styles.inlineIconBtn}
        >
          <View
            style={{
              width: 26,
              height: 26,
              borderRadius: radii.pill,
              backgroundColor: palette.surfaceMuted,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AppIcon name="close" size={16} tone="secondary" />
          </View>
        </Pressable>
      )}
    </View>
  );
}

export function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const palette = usePalette();
  return (
    <ApplePressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
      scaleTo={0.95}
      contentStyle={[
        styles.chip,
        {
          backgroundColor: selected ? palette.primarySoft : palette.surface,
          borderColor: selected ? palette.primaryFocus : palette.divider,
          borderWidth: selected ? 2 : 1,
          paddingHorizontal: selected ? 15 : 16,
        },
      ]}
    >
      {selected && <AppIcon name="check" size={16} tone="primary" />}
      <Copy kind="captionStrong" tone={selected ? 'primary' : 'ink'}>
        {label}
      </Copy>
    </ApplePressable>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: { value: T; label: string; icon?: IconName }[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
}) {
  const palette = usePalette();
  const dark = useIsDark();
  const [containerWidth, setContainerWidth] = useState(0);
  const activeIdx = Math.max(0, options.findIndex((o) => o.value === value));
  const gap = 4;
  const pad = 4;
  const slotWidth =
    containerWidth > 0 && options.length > 0
      ? (containerWidth - pad * 2 - gap * (options.length - 1)) / options.length
      : 0;
  const translateX = useSharedValue(0);
  const mounted = useRef(false);

  useEffect(() => {
    if (slotWidth <= 0) return;
    const target = activeIdx * (slotWidth + gap);
    if (!mounted.current) {
      translateX.set(target);
      mounted.current = true;
      return;
    }
    translateX.set(
      withSpring(target, {
        damping: 22,
        stiffness: 300,
        mass: 0.75,
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [activeIdx, slotWidth, translateX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      onLayout={(event) => {
        const w = event.nativeEvent.layout.width;
        if (w !== containerWidth) setContainerWidth(w);
      }}
      style={[
        styles.segmented,
        {
          backgroundColor: palette.surfaceMuted,
          borderColor: palette.divider,
        },
      ]}
    >
      {slotWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.segmentIndicator,
            {
              width: slotWidth,
              backgroundColor: palette.surface,
              borderColor: palette.divider,
              shadowColor: '#0F172A',
              shadowOpacity: dark ? 0 : 0.06,
              shadowRadius: 6,
              shadowOffset: { width: 0, height: 2 },
              elevation: dark ? 0 : 1,
            },
            indicatorStyle,
          ]}
        />
      )}
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <ApplePressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(option.value)}
            scaleTo={0.96}
            highlightTone="none"
            style={{ flex: 1 }}
            contentStyle={styles.segmentItem}
          >
            {option.icon && (
              <AppIcon
                name={option.icon}
                size={16}
                tone={selected ? 'primary' : 'secondary'}
              />
            )}
            <Copy
              kind="captionStrong"
              tone={selected ? 'ink' : 'secondary'}
              style={{ flexShrink: 1, textAlign: 'center' }}
            >
              {option.label}
            </Copy>
          </ApplePressable>
        );
      })}
    </View>
  );
}

export function Heading({
  children,
  back = false,
  backHref,
  action,
  subtitle,
}: PropsWithChildren<{
  back?: boolean;
  backHref?: Href;
  action?: ReactNode;
  subtitle?: string;
}>) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = !!action && (width < 420 || fontScale > 1.25);
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.header}>
        {back && (
          <IconButton
            name="arrow-back"
            label="Kembali"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace(backHref ?? '/beranda')
            }
          />
        )}
        <View accessibilityRole="header" style={{ flex: 1, gap: 2 }}>
          <Copy kind="title">{children}</Copy>
          {subtitle && (
            <Copy kind="caption" tone="secondary">
              {subtitle}
            </Copy>
          )}
        </View>
        {!stacked && action}
      </View>
      {stacked && <View style={{ alignItems: 'flex-start' }}>{action}</View>}
    </View>
  );
}

export function WebRefreshButton({
  onPress,
  busy = false,
  label = 'Muat ulang',
}: {
  onPress: () => void;
  busy?: boolean;
  label?: string;
}) {
  if (Platform.OS !== 'web') return null;
  return (
    <IconButton
      name="refresh"
      label={label}
      disabled={busy}
      onPress={onPress}
    />
  );
}

export function Screen({
  children,
  narrow,
  scroll = true,
  keyboard = false,
  tabInset = false,
}: PropsWithChildren<{
  narrow?: boolean;
  scroll?: boolean;
  keyboard?: boolean;
  tabInset?: boolean;
}>) {
  const palette = usePalette();
  const dark = useIsDark();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wide = width >= 600;
  const desktop = width >= 1024;
  const bottomPad = tabInset
    ? wide
      ? Math.max(112, 96 + insets.bottom)
      : Math.max(108, 92 + insets.bottom)
    : 32;
  const horizontal = width < 360 ? 16 : desktop ? 36 : wide ? 32 : 20;
  const frame = {
    width: '100%' as const,
    maxWidth: narrow ? (desktop ? 520 : 480) : desktop ? 1040 : 880,
    paddingHorizontal: horizontal,
  };
  const content = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.frame, frame, { paddingBottom: bottomPad }]}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.frame, frame, { flex: 1 }]}>{children}</View>
  );
  return (
    <SafeAreaView
      edges={tabInset ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom']}
      style={{ flex: 1, backgroundColor: palette.canvas }}
    >
      <Image
        source={dark ? bgTextureDark : bgTextureLight}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        accessible={false}
        enableLiveTextInteraction={false}
      />
      {keyboard && Platform.OS === 'ios' ? (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

export function BrandSplash() {
  const palette = usePalette();
  const dark = useIsDark();
  return (
    <Screen scroll={false}>
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
          paddingBottom: 24,
        }}
      >
        <View
          style={{
            width: 116,
            height: 116,
            borderRadius: 28,
            backgroundColor: '#FFFFFF',
            borderWidth: 1,
            borderColor: dark ? 'rgba(255,255,255,0.16)' : palette.divider,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: dark ? '#000000' : '#0F172A',
            shadowOpacity: dark ? 0.35 : 0.1,
            shadowRadius: 24,
            shadowOffset: { width: 0, height: 10 },
            elevation: dark ? 8 : 4,
          }}
        >
          <Image
            source={require('@/assets/images/ubd-emblem.png')}
            style={{ width: 84, height: 84 }}
            contentFit="contain"
            accessibilityLabel="Logo Universitas Buddhi Dharma"
          />
        </View>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Copy kind="heading" style={{ textAlign: 'center' }}>
            Universitas Buddhi Dharma
          </Copy>
          <Copy kind="caption" tone="secondary" style={{ textAlign: 'center' }}>
            Sistem Pendataan Mahasiswa
          </Copy>
        </View>
        <ActivityIndicator
          color={palette.primary}
          style={{ marginTop: 12 }}
          accessibilityLabel="Memuat"
        />
      </View>
    </Screen>
  );
}

export function Brand({ compact = false, inverse = false }: { compact?: boolean; inverse?: boolean }) {
  const palette = usePalette();
  const size = compact ? 28 : 38;
  return (
    <View style={[styles.brand, { gap: compact ? 10 : 12 }]}>
      <View
        style={{
          padding: compact ? 5 : 6,
          borderRadius: compact ? 10 : 12,
          backgroundColor: '#FFFFFF',
          borderWidth: 1,
          borderColor: inverse ? 'rgba(255,255,255,0.22)' : palette.divider,
        }}
      >
        <Image
          source={require('@/assets/images/ubd-emblem.png')}
          style={{ width: size, height: size }}
          contentFit="contain"
          accessible={false}
        />
      </View>
      <Copy
        kind={compact ? 'label' : 'bodyStrong'}
        tone={inverse ? 'onPanel' : 'ink'}
        style={{ flexShrink: 1 }}
      >
        Universitas Buddhi Dharma
      </Copy>
    </View>
  );
}

export function Message({
  text,
  error,
  success,
  action,
}: {
  text: string;
  error?: boolean;
  success?: boolean;
  action?: ReactNode;
}) {
  const palette = usePalette();
  const backgroundColor = error
    ? palette.errorSoft
    : success
      ? palette.successSoft
      : palette.surface;
  const borderColor = error
    ? palette.error
    : success
      ? palette.success
      : palette.divider;
  const iconTone: ColorTone = error ? 'error' : success ? 'success' : 'primary';
  const textTone: ColorTone = error ? 'error' : success ? 'success' : 'secondary';
  const iconName: IconName = error
    ? 'error-outline'
    : success
      ? 'check-circle-outline'
      : 'info-outline';
  return (
    <View
      accessibilityLiveRegion={error ? 'assertive' : 'polite'}
      style={[styles.message, { backgroundColor, borderColor }]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <AppIcon name={iconName} tone={iconTone} size={20} />
        <Copy kind="caption" tone={textTone} style={{ flex: 1 }}>
          {text}
        </Copy>
      </View>
      {action}
    </View>
  );
}

export function Loading() {
  const palette = usePalette();
  return (
    <View
      accessibilityLabel="Memuat"
      accessibilityRole="progressbar"
      style={{ paddingVertical: 28, alignItems: 'center' }}
    >
      <ActivityIndicator color={palette.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignSelf: 'center', gap: 20, paddingTop: 12 },
  header: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 },
  brand: { flexDirection: 'row', alignItems: 'center' },
  iconButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  inlineIconBtn: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: {
    minHeight: 50,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: radii.pill,
    borderWidth: 1,
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: radii.md,
    gap: 10,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: radii.pill,
    gap: 10,
  },
  chip: {
    minHeight: 48,
    borderRadius: radii.pill,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmented: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    padding: 4,
    gap: 4,
    minHeight: 52,
  },
  segmentItem: {
    minHeight: 44,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentIndicator: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  message: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  surface: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 18,
    gap: 16,
  },
  identityPanel: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: 22,
    gap: 18,
    overflow: 'hidden',
    isolation: 'isolate',
  },
  panelArtwork: {
    ...StyleSheet.absoluteFill,
    opacity: 0.92,
  },
});
