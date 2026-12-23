import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

function removeTempImage(uri: string) {
  if (uri.startsWith('blob:')) {
    URL.revokeObjectURL(uri);
    return;
  }
  if (!uri.startsWith('file:') || !uri.startsWith(Paths.cache.uri.replace(/\/?$/, '/'))) return;
  try {
    new File(uri).delete();
  } catch {
    // Android can remove the cache file before the picker returns.
  }
}

export async function pickStudentPhoto() {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1],
  });
  if (result.canceled) return;

  const asset = result.assets[0];
  try {
    if (asset.width * asset.height > 30_000_000 || (asset.fileSize ?? 0) > 25 * 1024 * 1024) {
      throw new Error('Foto terlalu besar. Pilih foto yang lebih kecil.');
    }
    const context = ImageManipulator.manipulate(asset.uri);
    try {
      if (Math.max(asset.width, asset.height) > 1024) {
        context.resize(asset.width >= asset.height ? { width: 1024 } : { height: 1024 });
      }
      const image = await context.renderAsync();
      try {
        const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
        removeTempImage(saved.uri);
        if (saved.base64 && saved.base64.length <= 699_052) return saved.base64;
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
