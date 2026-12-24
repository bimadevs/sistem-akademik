import { BottomSheet, Host, RNHostView } from '@expo/ui';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { ApplePressable } from './motion';
import { radii, usePalette } from './theme';
import { AppIcon, Copy } from './ui';

export type Option = { value: string; label: string };

export function Choices({
  options,
  value,
  onChange,
  disabled,
  horizontal = false,
}: {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  horizontal?: boolean;
}) {
  const palette = usePalette();
  return (
    <View
      accessibilityRole="radiogroup"
      style={{
        flexDirection: horizontal ? 'row' : 'column',
        gap: 10,
      }}
    >
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <ApplePressable
            key={option.value}
            accessibilityRole="radio"
            disabled={disabled}
            accessibilityState={{ checked: selected, disabled }}
            onPress={() => onChange(option.value)}
            scaleTo={0.97}
            style={horizontal ? { flex: 1 } : undefined}
            contentStyle={{
              minHeight: 52,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              paddingHorizontal: selected ? 13 : 14,
              paddingVertical: 10,
              borderColor: selected ? palette.primaryFocus : palette.divider,
              borderWidth: selected ? 2 : 1,
              borderRadius: radii.md,
              backgroundColor: selected ? palette.primarySoft : palette.surface,
              opacity: disabled ? 0.55 : 1,
            }}
          >
            <AppIcon
              name={selected ? 'check-circle' : 'radio-button-unchecked'}
              size={20}
              tone={selected ? 'primary' : 'secondary'}
            />
            <Copy
              kind={selected ? 'bodyStrong' : 'body'}
              tone={selected ? 'primary' : 'ink'}
              style={{ flex: 1 }}
            >
              {option.label}
            </Copy>
          </ApplePressable>
        );
      })}
    </View>
  );
}

export function Select({
  label,
  options,
  value,
  onChange,
  error,
  disabled,
  placeholder = 'Pilih fakultas',
}: {
  label: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
  placeholder?: string;
}) {
  const palette = usePalette();
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value)?.label ?? placeholder;
  const hasSelection = options.some((option) => option.value === value);

  return (
    <View style={{ gap: 8 }}>
      <Copy kind="captionStrong" tone={error ? 'error' : 'ink'}>
        {label}
      </Copy>
      <ApplePressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${current}`}
        accessibilityState={{ expanded: open, disabled }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        scaleTo={0.98}
        contentStyle={{
          minHeight: 52,
          borderWidth: open ? 2 : 1,
          borderRadius: radii.md,
          paddingHorizontal: open ? 13 : 14,
          paddingVertical: 10,
          backgroundColor: open ? palette.primarySoft : palette.surface,
          borderColor: error ? palette.error : open ? palette.primaryFocus : palette.outline,
          opacity: disabled ? 0.55 : 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <Copy
          kind={hasSelection ? 'body' : 'body'}
          tone={hasSelection ? 'ink' : 'secondary'}
          style={{ flex: 1 }}
        >
          {current}
        </Copy>
        <AppIcon
          name={open ? 'expand-less' : 'expand-more'}
          size={22}
          tone={open ? 'primary' : 'secondary'}
        />
      </ApplePressable>
      {error && (
        <Copy kind="caption" tone="error">
          {error}
        </Copy>
      )}
      <Host matchContents>
        <BottomSheet isPresented={open} onDismiss={() => setOpen(false)}>
          <RNHostView matchContents>
            <View
              style={{
                backgroundColor: palette.surface,
                paddingHorizontal: 20,
                paddingTop: 12,
                paddingBottom: 28,
                gap: 16,
                borderTopLeftRadius: radii.xl,
                borderTopRightRadius: radii.xl,
              }}
            >
              <View style={{ alignItems: 'center' }}>
                <View
                  style={{
                    width: 40,
                    height: 4,
                    borderRadius: radii.pill,
                    backgroundColor: palette.divider,
                  }}
                />
              </View>
              <Copy kind="heading">{label}</Copy>
              <ScrollView
                style={{ maxHeight: 380 }}
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled
              >
                <Choices
                  options={options}
                  value={value}
                  onChange={(next) => {
                    onChange(next);
                    setOpen(false);
                  }}
                />
              </ScrollView>
            </View>
          </RNHostView>
        </BottomSheet>
      </Host>
    </View>
  );
}
