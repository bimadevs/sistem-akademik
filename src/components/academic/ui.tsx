import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState, type ComponentProps, type ComponentRef, type PropsWithChildren, type ReactNode, type Ref } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text,
  TextInput, View, useWindowDimensions, type StyleProp, type TextInputProps, type TextStyle,
} from 'react-native';
import Animated, { Easing, FadeIn, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type, usePalette } from './theme';

export type IconName = ComponentProps<typeof MaterialIcons>['name'];
const panelEntrance = FadeIn.duration(200).easing(Easing.out(Easing.quad)).reduceMotion(ReduceMotion.System);
const panelStill = require('@/assets/images/academic-banner-still.png');

export function IdentityPanel({ children, artwork = panelStill, animate = false, artworkKey, onArtworkError }: PropsWithChildren<{
  artwork?: number; animate?: boolean; artworkKey?: number; onArtworkError?: () => void;
}>) {
  const palette = usePalette();
  return (
    <Animated.View entering={panelEntrance} style={[styles.identityPanel, { backgroundColor: palette.panel }]}>
      <Image key={artworkKey} source={artwork} style={styles.panelArtwork} contentFit="cover" contentPosition="right top"
        accessible={false} enableLiveTextInteraction={false} autoplay={animate} onError={onArtworkError} />
      {children}
    </Animated.View>
  );
}

export function Surface({ children }: PropsWithChildren) {
  const palette = usePalette();
  return <View style={[styles.surface, { backgroundColor: palette.surface, borderColor: palette.divider }]}>{children}</View>;
}

export function Copy({ children, kind = 'body', tone = 'ink', style }: PropsWithChildren<{
  kind?: keyof typeof type;
  tone?: keyof ReturnType<typeof usePalette>;
  style?: StyleProp<TextStyle>;
}>) {
  const palette = usePalette();
  return <Text style={[type[kind], { color: palette[tone] }, style]}>{children}</Text>;
}

export function AppIcon({ name, size = 24, tone = 'primary' }: {
  name: IconName; size?: number; tone?: keyof ReturnType<typeof usePalette>;
}) {
  const palette = usePalette();
  return <MaterialIcons name={name} size={size} color={palette[tone]} accessible={false}
    accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />;
}

export function IconButton({ name, label, onPress }: { name: IconName; label: string; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      android_ripple={{ color: palette.selected, borderless: true }}
      style={({ pressed }) => [styles.iconButton, pressed && { backgroundColor: palette.selected }]}>
      <AppIcon name={name} />
    </Pressable>
  );
}

export function Button({ label, onPress, busy, disabled, variant = 'primary', icon }: {
  label: string; onPress: () => void; busy?: boolean; disabled?: boolean;
  variant?: 'primary' | 'tonal' | 'outline'; icon?: IconName;
}) {
  const palette = usePalette();
  const foreground = variant === 'primary' ? 'onPrimary' : 'primary';
  const backgroundColor = variant === 'primary' ? palette.primary : variant === 'tonal' ? palette.selected : palette.surface;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy} onPress={onPress}
      style={({ pressed }) => [
        styles.button, { backgroundColor, borderColor: variant === 'outline' ? palette.outline : backgroundColor },
        (disabled || busy || pressed) && { opacity: disabled ? 0.5 : 0.78 },
      ]}>
      {busy ? <ActivityIndicator color={palette[foreground]} /> : icon && <AppIcon name={icon} size={20} tone={foreground} />}
      <Copy kind="label" tone={foreground} style={{ textAlign: 'center', flexShrink: 1 }}>{label}</Copy>
    </Pressable>
  );
}

export function Field({ label, error, secure, icon, inputRef, onFocus, onBlur, ...props }: TextInputProps & {
  label: string; error?: string; secure?: boolean; icon?: IconName; inputRef?: Ref<ComponentRef<typeof TextInput>>;
}) {
  const palette = usePalette();
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 8 }}>
      <Copy kind="label">{label}</Copy>
      <View style={[
        styles.field, { backgroundColor: palette.surface, borderColor: error ? palette.error : focused ? palette.primary : palette.outline },
        focused && { borderWidth: 2, paddingHorizontal: 11 },
      ]}>
        {icon && <AppIcon name={icon} size={22} tone={focused ? 'primary' : 'secondary'} />}
        <TextInput {...props} ref={inputRef} accessibilityLabel={label} placeholderTextColor={palette.secondary}
          selectionColor={palette.primary} secureTextEntry={secure && !visible}
          onFocus={(event) => { setFocused(true); onFocus?.(event); }} onBlur={(event) => { setFocused(false); onBlur?.(event); }}
          style={[type.body, { flex: 1, minWidth: 0, color: palette.ink, minHeight: 48, paddingVertical: 10 }]} />
        {secure && <IconButton name={visible ? 'visibility-off' : 'visibility'} label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          onPress={() => setVisible(!visible)} />}
      </View>
      {error && <Copy kind="caption" tone="error">{error}</Copy>}
    </View>
  );
}

export function Heading({ children, back = false, action }: PropsWithChildren<{ back?: boolean; action?: ReactNode }>) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = !!action && (width < 420 || fontScale > 1.25);
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.header}>
        {back && <IconButton name="arrow-back" label="Kembali" onPress={() => router.canGoBack() ? router.back() : router.replace('/beranda')} />}
        <View accessibilityRole="header" style={{ flex: 1 }}><Copy kind="title">{children}</Copy></View>
        {!stacked && action}
      </View>
      {stacked && <View style={{ alignItems: 'flex-start' }}>{action}</View>}
    </View>
  );
}

export function Screen({ children, narrow, scroll = true, keyboard = false }: PropsWithChildren<{
  narrow?: boolean; scroll?: boolean; keyboard?: boolean;
}>) {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const frame = { width: '100%' as const, maxWidth: narrow ? 480 : 840, paddingHorizontal: width < 360 ? 16 : width >= 600 ? 32 : 20 };
  const content = scroll ? (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.frame, frame, { paddingBottom: 32 }]}>
      {children}
    </ScrollView>
  ) : <View style={[styles.frame, frame, { flex: 1 }]}>{children}</View>;
  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: palette.canvas }}>
      {keyboard && Platform.OS === 'ios' ? <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">{content}</KeyboardAvoidingView> : content}
    </SafeAreaView>
  );
}

export function Brand({ compact = false, inverse = false }: { compact?: boolean; inverse?: boolean }) {
  const size = compact ? 36 : 48;
  return (
    <View style={[styles.brand, { gap: compact ? 10 : 12 }]}>
      <View style={{ padding: compact ? 4 : 6, borderRadius: 10, backgroundColor: '#FFFFFF' }}>
        <Image source={require('@/assets/images/ubd-emblem.png')} style={{ width: size, height: size }}
          contentFit="contain" accessible={false} />
      </View>
      <Copy kind={compact ? 'label' : 'heading'} tone={inverse ? 'onPanel' : 'ink'} style={{ flexShrink: 1 }}>Universitas Buddhi Dharma</Copy>
    </View>
  );
}

export function Message({ text, error, action }: { text: string; error?: boolean; action?: ReactNode }) {
  const palette = usePalette();
  return (
    <View accessibilityLiveRegion={error ? 'assertive' : 'polite'}
      style={[styles.message, { backgroundColor: palette.surface, borderColor: error ? palette.error : palette.divider }]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
        <AppIcon name={error ? 'error-outline' : 'info-outline'} tone={error ? 'error' : 'primary'} size={20} />
        <Copy tone={error ? 'error' : 'secondary'} style={{ flex: 1 }}>{text}</Copy>
      </View>
      {action}
    </View>
  );
}

export function Loading() {
  const palette = usePalette();
  return <View accessibilityLabel="Memuat" accessibilityRole="progressbar" style={{ paddingVertical: 24 }}>
    <ActivityIndicator color={palette.primary} />
  </View>;
}

const styles = StyleSheet.create({
  frame: { alignSelf: 'center', gap: 20, paddingTop: 12 },
  header: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24 },
  button: { minHeight: 52, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, borderWidth: 1, gap: 8, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 52, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, gap: 8 },
  message: { borderRadius: 14, borderWidth: 1, padding: 16, gap: 12 },
  surface: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 16 },
  identityPanel: { borderRadius: 20, padding: 20, gap: 16, overflow: 'hidden', isolation: 'isolate' },
  panelArtwork: { position: 'absolute', right: 0, top: 0, width: '100%', height: 132, opacity: 0.75 },
});
