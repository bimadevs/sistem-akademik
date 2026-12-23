import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState, type ComponentProps, type PropsWithChildren, type ReactNode } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text,
  TextInput, View, useWindowDimensions, type StyleProp, type TextInputProps, type TextStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type, usePalette } from './theme';

export type IconName = ComponentProps<typeof MaterialIcons>['name'];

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
  return <MaterialIcons name={name} size={size} color={palette[tone]} accessible={false} />;
}

export function IconButton({ name, label, onPress }: { name: IconName; label: string; onPress: () => void }) {
  const palette = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      android_ripple={{ color: palette.selected, borderless: true }} style={styles.iconButton}>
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
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy} onPress={onPress}
      style={({ pressed }) => [
        styles.button, { backgroundColor, borderColor: variant === 'outline' ? palette.outline : backgroundColor },
        (disabled || busy || pressed) && { opacity: disabled ? 0.5 : 0.78 },
      ]}>
      {busy ? <ActivityIndicator color={palette[foreground]} /> : icon && <AppIcon name={icon} size={20} tone={foreground} />}
      <Copy kind="label" tone={foreground} style={{ textAlign: 'center' }}>{label}</Copy>
    </Pressable>
  );
}

export function Field({ label, error, secure, ...props }: TextInputProps & { label: string; error?: string; secure?: boolean }) {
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
        <TextInput {...props} accessibilityLabel={label} placeholderTextColor={palette.secondary}
          selectionColor={palette.primary} secureTextEntry={secure && !visible}
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={[type.body, { flex: 1, minWidth: 0, color: palette.ink, minHeight: 48, paddingVertical: 10 }]} />
        {secure && <IconButton name={visible ? 'visibility-off' : 'visibility'} label={visible ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          onPress={() => setVisible(!visible)} />}
      </View>
      {error && <Copy kind="caption" tone="error">{error}</Copy>}
    </View>
  );
}

export function Heading({ children, back = false, action }: PropsWithChildren<{ back?: boolean; action?: ReactNode }>) {
  return (
    <View style={styles.header}>
      {back && <IconButton name="arrow-back" label="Kembali" onPress={() => router.canGoBack() ? router.back() : router.replace('/beranda')} />}
      <View accessibilityRole="header" style={{ flex: 1 }}><Copy kind="title">{children}</Copy></View>
      {action}
    </View>
  );
}

export function Screen({ children, narrow, scroll = true, keyboard = false }: PropsWithChildren<{
  narrow?: boolean; scroll?: boolean; keyboard?: boolean;
}>) {
  const palette = usePalette();
  const { width } = useWindowDimensions();
  const frame = { width: '100%' as const, maxWidth: narrow ? 480 : 840, paddingHorizontal: width < 360 ? 16 : 20 };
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

export function Brand({ compact = false }: { compact?: boolean }) {
  const size = compact ? 32 : 64;
  return (
    <View style={[styles.brand, { gap: compact ? 8 : 16, alignItems: compact ? 'center' : 'flex-start' }]}>
      <Image source={require('@/assets/images/ubd-emblem.png')} style={{ width: size, height: size }}
        contentFit="contain" accessible={false} />
      <Copy kind={compact ? 'label' : 'heading'} style={{ flexShrink: 1 }}>Universitas Buddhi Dharma</Copy>
    </View>
  );
}

export function Message({ text, error, action }: { text: string; error?: boolean; action?: ReactNode }) {
  const palette = usePalette();
  return (
    <View accessibilityLiveRegion={error ? 'assertive' : 'polite'}
      style={[styles.message, { backgroundColor: palette.surface, borderColor: palette.divider }]}>
      <Copy tone={error ? 'error' : 'secondary'}>{text}</Copy>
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

export const styles = StyleSheet.create({
  frame: { alignSelf: 'center', gap: 20, paddingTop: 12 },
  header: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 24 },
  button: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 1, gap: 8, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 52, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, gap: 8 },
  message: { borderRadius: 12, borderWidth: 1, padding: 16, gap: 12 },
});
