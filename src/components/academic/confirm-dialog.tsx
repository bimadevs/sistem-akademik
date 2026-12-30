import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { Alert, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';

import { radii, useIsDark, usePalette } from './theme';
import { Button, Copy } from './ui';

export type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  singleAction?: boolean;
};

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

export function ConfirmDialogProvider({ children }: PropsWithChildren) {
  const palette = usePalette();
  const dark = useIsDark();
  const [dialog, setDialog] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((accepted: boolean) => void) | null>(null);

  const settle = useCallback((accepted: boolean) => {
    const resolve = resolver.current;
    resolver.current = null;
    setDialog(null);
    resolve?.(accepted);
  }, []);

  const confirm = useCallback<ConfirmFn>((options) => {
    if (Platform.OS !== 'web') {
      return new Promise<boolean>((resolve) => {
        if (options.singleAction) {
          Alert.alert(options.title, options.message, [
            { text: options.confirmLabel ?? 'OK', onPress: () => resolve(true) },
          ]);
          return;
        }
        Alert.alert(
          options.title,
          options.message,
          [
            {
              text: options.cancelLabel ?? 'Batal',
              style: 'cancel',
              onPress: () => resolve(false),
            },
            {
              text: options.confirmLabel ?? 'Lanjutkan',
              style: options.destructive ? 'destructive' : 'default',
              onPress: () => resolve(true),
            },
          ],
          { cancelable: true, onDismiss: () => resolve(false) },
        );
      });
    }

    if (resolver.current) {
      resolver.current(false);
    }
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
      setDialog(options);
    });
  }, []);

  useEffect(() => {
    if (Platform.OS !== 'web' || !dialog || typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        settle(dialog.singleAction ? true : false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, settle]);

  useEffect(() => {
    return () => {
      if (resolver.current) {
        resolver.current(false);
        resolver.current = null;
      }
    };
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {Platform.OS === 'web' && (
        <Modal
          visible={!!dialog}
          transparent
          animationType="fade"
          onRequestClose={() => settle(dialog?.singleAction ? true : false)}
        >
          <View style={styles.overlay}>
            <Pressable
              accessibilityLabel="Tutup dialog"
              style={StyleSheet.absoluteFill}
              onPress={() => settle(dialog?.singleAction ? true : false)}
            />
            {dialog && (
              <View
                accessibilityRole="alert"
                style={[
                  styles.card,
                  {
                    backgroundColor: palette.surface,
                    borderColor: palette.divider,
                    shadowColor: '#000000',
                    shadowOpacity: dark ? 0.55 : 0.18,
                    shadowRadius: 28,
                    shadowOffset: { width: 0, height: 12 },
                  },
                ]}
              >
                <View style={{ gap: 8 }}>
                  <Copy kind="heading">{dialog.title}</Copy>
                  <Copy kind="body" tone="secondary">
                    {dialog.message}
                  </Copy>
                </View>
                <View style={styles.actions}>
                  {!dialog.singleAction && (
                    <View style={{ flex: 1, minWidth: 112 }}>
                      <Button
                        label={dialog.cancelLabel ?? 'Batal'}
                        variant="outline"
                        onPress={() => settle(false)}
                      />
                    </View>
                  )}
                  <View style={{ flex: 1, minWidth: 112 }}>
                    <Button
                      label={dialog.confirmLabel ?? (dialog.singleAction ? 'Mengerti' : 'Lanjutkan')}
                      variant={dialog.destructive ? 'danger' : 'primary'}
                      onPress={() => settle(true)}
                    />
                  </View>
                </View>
              </View>
            )}
          </View>
        </Modal>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('ConfirmDialogProvider tidak tersedia.');
  return ctx;
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: 22,
    gap: 20,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'flex-end',
  },
});
