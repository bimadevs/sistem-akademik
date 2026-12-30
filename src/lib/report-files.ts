import { isRunningInExpoGo } from 'expo';
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import { Platform } from 'react-native';

import { requestBinary, type Report } from './api';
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

async function loadWebEmblemBase64() {
  const emblem = Asset.fromModule(require('@/assets/images/ubd-emblem.png'));
  await emblem.downloadAsync();
  const uri = emblem.localUri ?? emblem.uri;
  if (!uri) throw new Error('Logo UBD belum tersedia.');
  const response = await globalThis.fetch(uri);
  if (!response.ok) throw new Error('Logo UBD belum dapat dimuat.');
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      if (comma === -1) {
        reject(new Error('Format logo UBD tidak valid.'));
        return;
      }
      resolve(result.slice(comma + 1));
    };
    reader.onerror = () => reject(new Error('Logo UBD belum dapat dibaca.'));
    reader.readAsDataURL(blob);
  });
}

export async function downloadReportPdfWeb(report: Report, facultyId: string) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const params = new URLSearchParams();
  if (facultyId) params.set('facultyId', facultyId);
  if (report.snapshotId) params.set('snapshotId', report.snapshotId);
  const query = params.toString();
  const { blob, fileName } = await requestBinary(`/reports/students/pdf${query ? `?${query}` : ''}`);
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName ?? reportFileName(report.generatedAt);
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}

export async function printReportWeb(report: Report) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const logo = await loadWebEmblemBase64();
  const html = buildReportHtml(report, logo);
  const previousTitle = document.title;
  const printTitle = reportFileName(report.generatedAt).replace(/\.pdf$/i, '');

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';

  await new Promise<void>((resolve, reject) => {
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      document.title = previousTitle;
      iframe.remove();
    };
    iframe.onload = async () => {
      try {
        const frameWindow = iframe.contentWindow;
        const frameDoc = iframe.contentDocument;
        if (!frameWindow || !frameDoc) throw new Error('Jendela cetak tidak tersedia.');
        const images = Array.from(frameDoc.images);
        await Promise.all(
          images.map((img) =>
            img.complete
              ? Promise.resolve()
              : new Promise<void>((done) => {
                  img.addEventListener('load', () => done(), { once: true });
                  img.addEventListener('error', () => done(), { once: true });
                }),
          ),
        );
        document.title = printTitle;
        frameWindow.addEventListener('afterprint', cleanup, { once: true });
        setTimeout(cleanup, 60_000);
        frameWindow.focus();
        frameWindow.print();
        resolve();
      } catch (error) {
        cleanup();
        reject(error);
      }
    };
    iframe.onerror = () => {
      cleanup();
      reject(new Error('Dokumen cetak belum dapat disiapkan.'));
    };
    iframe.srcdoc = html;
    document.body.appendChild(iframe);
  });
}

export async function renderReport(report: Report) {
  if (Platform.OS === 'web') {
    await printReportWeb(report);
    return null;
  }
  const emblem = Asset.fromModule(require('@/assets/images/ubd-emblem.png'));
  // Android release builds can mark a drawable name as downloaded before it has a cache file.
  const asset = Platform.OS === 'android' && !emblem.uri.includes(':') ? new Asset(emblem) : emblem;
  await asset.downloadAsync();
  if (!asset.localUri) throw new Error('Logo UBD belum tersedia.');
  const logo = await new File(asset.localUri).base64();
  const html = buildReportHtml(report, logo);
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
