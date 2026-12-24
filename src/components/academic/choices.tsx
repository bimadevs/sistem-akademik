import { BottomSheet, Host, RNHostView } from '@expo/ui';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { AppIcon, Copy } from './ui';
import { usePalette } from './theme';

export type Option = { value: string; label: string };

export function Choices({ options, value, onChange, disabled }: {
  options: Option[]; value: string; onChange: (value: string) => void; disabled?: boolean;
}) {
  const palette = usePalette();
  return (
    <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable key={option.value} accessibilityRole="radio" disabled={disabled}
            accessibilityState={{ checked: selected, disabled }}
            android_ripple={{ color: palette.selected }} onPress={() => onChange(option.value)}
            style={{
              minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 8,
              borderColor: selected ? palette.primary : palette.outline, borderWidth: 1, borderRadius: 14,
              backgroundColor: selected ? palette.selected : palette.surface,
            }}>
            <AppIcon name={selected ? 'radio-button-checked' : 'radio-button-unchecked'} size={20} />
            <Copy style={{ flex: 1 }}>{option.label}</Copy>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Select({ label, options, value, onChange, error, disabled }: {
  label: string; options: Option[]; value: string; onChange: (value: string) => void; error?: string; disabled?: boolean;
}) {
  const palette = usePalette();
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value)?.label ?? 'Pilih fakultas';
  return (
    <View style={{ gap: 8 }}>
      <Copy kind="label">{label}</Copy>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}, ${current}`}
        accessibilityState={{ expanded: open, disabled }} disabled={disabled} onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          minHeight: 52, borderWidth: 1, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 10,
          backgroundColor: pressed || open ? palette.selected : palette.surface,
          borderColor: error ? palette.error : open ? palette.primary : palette.outline, opacity: disabled ? 0.65 : 1,
          flexDirection: 'row', alignItems: 'center', gap: 8,
        })}>
        <Copy style={{ flex: 1 }}>{current}</Copy><AppIcon name="expand-more" />
      </Pressable>
      {error && <Copy kind="caption" tone="error">{error}</Copy>}
      <Host matchContents>
        <BottomSheet isPresented={open} onDismiss={() => setOpen(false)}>
          <RNHostView matchContents>
            <View style={{ backgroundColor: palette.surface, padding: 20, gap: 16 }}>
              <Copy kind="heading">{label}</Copy>
              <ScrollView style={{ maxHeight: 380 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
                <Choices options={options} value={value} onChange={(next) => { onChange(next); setOpen(false); }} />
              </ScrollView>
            </View>
          </RNHostView>
        </BottomSheet>
      </Host>
    </View>
  );
}
