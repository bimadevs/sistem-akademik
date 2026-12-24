import Constants from 'expo-constants';
import { View } from 'react-native';

import { ExternalLink } from '@/components/external-link';
import { type, usePalette } from './theme';
import { Copy } from './ui';

export function AppCredit() {
  const palette = usePalette();
  const version = Constants.expoConfig?.version;

  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        columnGap: 14,
        paddingTop: 4,
      }}
    >
      {version && (
        <Copy kind="fine" tone="secondary">
          Versi {version}
        </Copy>
      )}
      <ExternalLink
        href="https://bimadev.my.id"
        accessibilityRole="link"
        style={[
          type.fine,
          {
            color: palette.primary,
            fontFamily: 'Inter_600SemiBold',
            minHeight: 48,
            paddingVertical: 16,
            paddingHorizontal: 4,
          },
        ]}
      >
        Build by BimaDev
      </ExternalLink>
    </View>
  );
}
