import { isRunningInExpoGo } from 'expo';
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import { Platform } from 'react-native';
import type { Report } from './api';
import { buildReportHtml, reportFileName } from './report-html';

const folderName = 'ubd-reports';

export function cleanReportFiles() {
  if (Platform.OS === 'web') return;
  const folder = new Directory(Paths.cache, folderName);
  try {
    if (folder.exists) folder.delete();
  } catch {
    // The OS can retain a shared file until the receiving application closes it.
  }
}

export async function renderReport(report: Report) {
  const emblem = Asset.fromModule(require('@/assets/images/ubd-emblem.png'));
  // Android release builds can mark a drawable name as downloaded before it has a cache file.
  const asset = Platform.OS === 'android' && !emblem.uri.includes(':') ? new Asset(emblem) : emblem;
  await asset.downloadAsync();
  if (!asset.localUri) throw new Error('Logo UBD belum tersedia.');
  const logo = await new File(asset.localUri).base64();
  const html = buildReportHtml(report, logo);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return null;
  }
  const options = { html, width: 595, height: 842 };
  const rendered = await Print.printToFileAsync({ ...options, base64: isRunningInExpoGo() });
  const folder = new Directory(Paths.cache, folderName, new Date(report.generatedAt).getTime().toString());
  if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
  const target = new File(folder, reportFileName(report.generatedAt));
  if (target.exists) target.delete();
  if (rendered.uri.startsWith(Paths.cache.uri.replace(/\/?$/, '/'))) {
    await new File(rendered.uri).move(target);
  } else {
    // Expo Go restricts sharing to the project cache, while Print writes to the host cache.
    const bytes = rendered.base64 ?? (await Print.printToFileAsync({ ...options, base64: true })).base64;
    if (!bytes) throw new Error('Berkas PDF belum tersedia.');
    await target.write(bytes, { encoding: 'base64' });
  }
  return target.uri;
}
