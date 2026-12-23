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
  const asset = Asset.fromModule(require('@/assets/images/ubd-emblem.png'));
  await asset.downloadAsync();
  if (!asset.localUri) throw new Error('Logo UBD belum tersedia.');
  const logo = await new File(asset.localUri).base64();
  const html = buildReportHtml(report, logo);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return null;
  }
  const rendered = await Print.printToFileAsync({ html, width: 595, height: 842 });
  const folder = new Directory(Paths.cache, folderName, new Date(report.generatedAt).getTime().toString());
  if (!folder.exists) folder.create({ intermediates: true, idempotent: true });
  const source = new File(rendered.uri);
  const target = new File(folder, reportFileName(report.generatedAt));
  if (target.exists) target.delete();
  source.move(target);
  return target.uri;
}
