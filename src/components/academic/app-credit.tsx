import Constants from 'expo-constants';
import { View } from 'react-native';

import { ExternalLink } from '@/components/external-link';
import { type, usePalette } from './theme';
import { Copy } from './ui';

export function AppCredit() {
  const palette = usePalette();
  const version = Constants.expoConfig?.version;

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 12 }}>
      {version && <Copy kind="caption" tone="secondary">Versi {version}</Copy>}
      <ExternalLink href="https://bimadev.my.id" accessibilityRole="link"
        style={[type.caption, { color: palette.primary, textDecorationLine: 'underline', minHeight: 48, paddingVertical: 14 }]}>
        Build by BimaDev
      </ExternalLink>
    </View>
  );
}
