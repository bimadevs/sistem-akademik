import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

function removeTempImage(uri: string) {
  if (uri.startsWith('blob:')) {
    if (typeof URL !== 'undefined') URL.revokeObjectURL(uri);
    return;
  }
  if (Platform.OS === 'web') return;
  if (!uri.startsWith('file:') || !uri.startsWith(Paths.cache.uri.replace(/\/?$/, '/'))) return;
  try {
    new File(uri).delete();
  } catch {
    // Android can remove the cache file before the picker returns.
  }
}

function stripDataUriPrefix(value: string) {
  const comma = value.indexOf(',');
  return value.startsWith('data:') && comma !== -1 ? value.slice(comma + 1) : value;
}

export async function pickStudentPhoto() {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1],
  });
  if (result.canceled) return;

  const asset = result.assets[0];
  try {
    const pixels = asset.width > 0 && asset.height > 0 ? asset.width * asset.height : 0;
    if (pixels > 30_000_000 || (asset.fileSize ?? 0) > 25 * 1024 * 1024) {
      throw new Error('Foto terlalu besar. Pilih foto yang lebih kecil.');
    }
    const context = ImageManipulator.manipulate(asset.uri);
    try {
      if (asset.width > 0 && asset.height > 0 && Math.max(asset.width, asset.height) > 1024) {
        context.resize(asset.width >= asset.height ? { width: 1024 } : { height: 1024 });
      }
      const image = await context.renderAsync();
      try {
        const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
        removeTempImage(saved.uri);
        const cleanBase64 = saved.base64 ? stripDataUriPrefix(saved.base64) : undefined;
        if (cleanBase64 && cleanBase64.length <= 699_052) return cleanBase64;
        throw new Error('Foto terlalu besar. Pilih foto yang lebih kecil.');
      } finally {
        image.release();
      }
    } finally {
      context.release();
    }
  } finally {
    removeTempImage(asset.uri);
  }
}
