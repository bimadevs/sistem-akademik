import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import * as Print from 'expo-print';
import { Platform } from 'react-native';

import { genderLabel, type Student } from './api';

const CODE39_PATTERNS: Record<string, string> = {
  '0': 'nnnwwnwnn',
  '1': 'wnnwnnnnw',
  '2': 'nnwwnnnnw',
  '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn',
  '6': 'nnwwwnnnn',
  '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn',
  '9': 'nnwwnnwnn',
  '*': 'nwnnwnwnn',
};

const NARROW_WEIGHT = 1;
const WIDE_WEIGHT = 2.5;

export type BarcodeModule = {
  bar: boolean;
  weight: number;
};

/** Encodes numeric NIM digits as an ISO/IEC 16388 Code 39 symbol (*NIM*). */
export function encodeCode39(nim: string): {
  modules: BarcodeModule[];
  totalWeight: number;
  encodedText: string;
} {
  const digits = nim.replace(/\D/g, '') || '0';
  const encodedText = `*${digits}*`;
  const modules: BarcodeModule[] = [];
  let totalWeight = 0;

  for (let c = 0; c < encodedText.length; c += 1) {
    const pattern = CODE39_PATTERNS[encodedText[c]] ?? CODE39_PATTERNS['0'];
    for (let i = 0; i < pattern.length; i += 1) {
      const weight = pattern[i] === 'w' ? WIDE_WEIGHT : NARROW_WEIGHT;
      modules.push({ bar: i % 2 === 0, weight });
      totalWeight += weight;
    }
    if (c < encodedText.length - 1) {
      modules.push({ bar: false, weight: NARROW_WEIGHT });
      totalWeight += NARROW_WEIGHT;
    }
  }

  return { modules, totalWeight, encodedText };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) =>
    ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    })[character] ?? character,
  );
}

const dateShort = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeZone: 'Asia/Jakarta',
});

const dateFull = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
});

const emptyPortraitSvg = `<svg class="photo-placeholder" role="img" aria-label="Foto mahasiswa kosong" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 120">
  <rect width="90" height="120" fill="#EDF2F7"/>
  <circle cx="45" cy="44" r="18" fill="#94A3B8"/>
  <path fill="#94A3B8" d="M13 108c3-21 15-33 32-33s29 12 32 33v12H13z"/>
</svg>`;

export function buildCode39Svg(nim: string) {
  const { modules, totalWeight } = encodeCode39(nim);
  const quietZone = 8;
  const height = 36;
  const viewWidth = totalWeight + quietZone * 2;
  let x = quietZone;
  const rects: string[] = [];

  for (const mod of modules) {
    if (mod.bar) {
      rects.push(`<rect x="${x.toFixed(2)}" y="0" width="${mod.weight.toFixed(2)}" height="${height}" fill="#111111"/>`);
    }
    x += mod.weight;
  }

  return `<svg class="barcode-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewWidth.toFixed(2)} ${height}" preserveAspectRatio="none" role="img" aria-label="Barcode Code 39 NIM ${escapeHtml(nim)}">${rects.join('')}</svg>`;
}

export function buildStudentCardHtml(
  student: Student,
  logoBase64: string,
  photoBase64?: string | null,
) {
  const safeLogo = escapeHtml(logoBase64);
  const safeName = escapeHtml(student.name);
  const safeNim = escapeHtml(student.nim);
  const safeFaculty = escapeHtml(student.faculty.name);
  const safeGender = escapeHtml(genderLabel(student.gender));
  const safeCreated = escapeHtml(dateShort.format(new Date(student.createdAt)));
  const printedAt = escapeHtml(`${dateFull.format(new Date())} WIB`);

  const photoHtml = photoBase64
    ? `<img class="photo" alt="Foto ${safeName}" src="data:image/jpeg;base64,${escapeHtml(photoBase64)}"/>`
    : emptyPortraitSvg;

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>KTM-${safeNim}</title>
  <style>
    @page { size: A4 portrait; margin: 16mm; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #1c2026;
      font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, "Helvetica Neue", "Liberation Sans", Arial, sans-serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .sheet-header {
      border-bottom: 0.4mm solid #0066cc;
      padding-bottom: 3mm;
      margin-bottom: 8mm;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 6mm;
    }
    .sheet-title {
      font-size: 13pt;
      font-weight: 700;
      color: #1c2026;
      margin: 0;
    }
    .sheet-sub {
      font-size: 8pt;
      color: #5c6470;
      margin-top: 1mm;
    }
    .sheet-date {
      font-size: 7.5pt;
      color: #5c6470;
      text-align: right;
      white-space: nowrap;
      font-variant-numeric: tabular-nums;
    }
    .cards-stack {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10mm;
    }
    .card-block {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 2mm;
    }
    .side-label {
      font-size: 7.5pt;
      font-weight: 600;
      color: #5c6470;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .cut-guide {
      padding: 2mm;
      border: 0.2mm dashed #cbd5e1;
      border-radius: 4mm;
    }
    .card {
      width: 85.6mm;
      min-height: 53.98mm;
      border-radius: 3.18mm;
      border: 0.25mm solid #cbd5e1;
      background: #ffffff;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      position: relative;
    }
    /* Front Face */
    .front-header {
      background: #0066cc;
      border-bottom: 0.6mm solid #004c99;
      padding: 2.6mm 3.4mm;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2mm;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 2.2mm;
      min-width: 0;
    }
    .logo-badge {
      width: 7.6mm;
      height: 7.6mm;
      border-radius: 1.8mm;
      background: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      padding: 0.6mm;
    }
    .logo-badge img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .brand-title {
      font-size: 7.2pt;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: 0.03em;
      line-height: 1.15;
      text-transform: uppercase;
    }
    .brand-sub {
      font-size: 5.5pt;
      font-weight: 600;
      color: rgba(255,255,255,0.88);
      letter-spacing: 0.06em;
      line-height: 1.2;
      text-transform: uppercase;
    }
    .ktm-tag {
      font-size: 5.8pt;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: 0.06em;
      padding: 0.7mm 1.8mm;
      border-radius: 999px;
      border: 0.2mm solid rgba(255,255,255,0.45);
      background: rgba(255,255,255,0.14);
      flex-shrink: 0;
    }
    .front-body {
      flex: 1;
      padding: 3.2mm 3.4mm;
      display: flex;
      gap: 3.4mm;
      align-items: flex-start;
      position: relative;
      overflow: hidden;
    }
    .watermark {
      position: absolute;
      right: -3mm;
      bottom: -4mm;
      width: 22mm;
      height: 22mm;
      opacity: 0.06;
      pointer-events: none;
    }
    .photo-frame {
      width: 21mm;
      height: 28mm;
      border-radius: 1.6mm;
      border: 0.25mm solid #cbd5e1;
      background: #edf2f7;
      overflow: hidden;
      flex-shrink: 0;
      position: relative;
      z-index: 1;
    }
    .photo, .photo-placeholder {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .fields {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 1.9mm;
      position: relative;
      z-index: 1;
    }
    .field-label {
      font-size: 4.8pt;
      font-weight: 600;
      letter-spacing: 0.06em;
      color: #64748b;
      text-transform: uppercase;
      line-height: 1.1;
    }
    .student-name {
      font-size: 8.6pt;
      font-weight: 700;
      color: #1c2026;
      line-height: 1.2;
      margin-top: 0.4mm;
      overflow-wrap: anywhere;
    }
    .student-nim {
      font-size: 8.2pt;
      font-weight: 700;
      color: #0066cc;
      letter-spacing: 0.04em;
      line-height: 1.2;
      margin-top: 0.4mm;
      font-variant-numeric: tabular-nums;
    }
    .meta-row {
      display: flex;
      gap: 3mm;
      flex-wrap: wrap;
    }
    .meta-col { min-width: 0; }
    .meta-value {
      font-size: 6.4pt;
      font-weight: 600;
      color: #1c2026;
      line-height: 1.22;
      margin-top: 0.3mm;
      overflow-wrap: anywhere;
    }
    .card-footer {
      background: #f6f8fb;
      border-top: 0.2mm solid #e2e8f0;
      padding: 1.6mm 3.4mm;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 2mm;
      font-size: 5.2pt;
      color: #5c6470;
    }
    .footer-brand {
      display: flex;
      align-items: center;
      gap: 1.4mm;
      font-weight: 600;
      color: #1c2026;
    }
    .footer-logo {
      width: 3.4mm;
      height: 3.4mm;
      object-fit: contain;
    }
    /* Back Face */
    .back-band {
      background: #1c2026;
      padding: 2.6mm 3.4mm;
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: #ffffff;
    }
    .back-band-title {
      font-size: 6.2pt;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .back-band-sub {
      font-size: 5.2pt;
      font-weight: 600;
      color: rgba(255,255,255,0.75);
      letter-spacing: 0.05em;
      text-transform: uppercase;
    }
    .back-body {
      flex: 1;
      padding: 3mm 3.4mm 2.4mm;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 2.4mm;
    }
    .notes {
      margin: 0;
      padding-left: 3.2mm;
      font-size: 5.4pt;
      line-height: 1.42;
      color: #475569;
    }
    .notes li + li { margin-top: 0.5mm; }
    .barcode-box {
      border: 0.2mm solid #e2e8f0;
      border-radius: 1.8mm;
      background: #ffffff;
      padding: 2mm 3mm 1.5mm;
      text-align: center;
    }
    .barcode-svg {
      width: 100%;
      height: 10.5mm;
      display: block;
    }
    .barcode-caption {
      font-size: 6.4pt;
      font-weight: 600;
      letter-spacing: 0.14em;
      color: #1c2026;
      margin-top: 0.8mm;
      font-variant-numeric: tabular-nums;
    }
    .print-note {
      margin-top: 8mm;
      font-size: 7.4pt;
      color: #64748b;
      text-align: center;
    }
  </style>
</head>
<body>
  <header class="sheet-header">
    <div>
      <h1 class="sheet-title">Kartu Tanda Mahasiswa</h1>
      <div class="sheet-sub">Universitas Buddhi Dharma &middot; Ukuran cetak standar CR80 (85,6 &times; 54 mm)</div>
    </div>
    <div class="sheet-date">${printedAt}</div>
  </header>

  <main class="cards-stack">
    <section class="card-block">
      <div class="side-label">Sisi Depan</div>
      <div class="cut-guide">
        <div class="card">
          <div class="front-header">
            <div class="brand">
              <div class="logo-badge"><img alt="Logo UBD" src="data:image/png;base64,${safeLogo}"/></div>
              <div>
                <div class="brand-title">Universitas Buddhi Dharma</div>
                <div class="brand-sub">Kartu Tanda Mahasiswa</div>
              </div>
            </div>
            <div class="ktm-tag">KTM</div>
          </div>
          <div class="front-body">
            <img class="watermark" alt="" src="data:image/png;base64,${safeLogo}"/>
            <div class="photo-frame">${photoHtml}</div>
            <div class="fields">
              <div>
                <div class="field-label">Nama Mahasiswa</div>
                <div class="student-name">${safeName}</div>
              </div>
              <div>
                <div class="field-label">Nomor Induk Mahasiswa</div>
                <div class="student-nim">${safeNim}</div>
              </div>
              <div class="meta-row">
                <div class="meta-col" style="flex:1.4">
                  <div class="field-label">Fakultas</div>
                  <div class="meta-value">${safeFaculty}</div>
                </div>
                <div class="meta-col" style="flex:0.8">
                  <div class="field-label">Jenis Kelamin</div>
                  <div class="meta-value">${safeGender}</div>
                </div>
              </div>
            </div>
          </div>
          <div class="card-footer">
            <span>Tercatat ${safeCreated}</span>
            <span style="font-weight:600;color:#0066cc;">Referensi Akademik Internal</span>
          </div>
        </div>
      </div>
    </section>

    <section class="card-block">
      <div class="side-label">Sisi Belakang</div>
      <div class="cut-guide">
        <div class="card">
          <div class="back-band">
            <span class="back-band-title">Universitas Buddhi Dharma</span>
            <span class="back-band-sub">Identitas Internal</span>
          </div>
          <div class="back-body">
            <ol class="notes">
              <li>Kartu ini merupakan tampilan referensi identitas mahasiswa pada sistem akademik internal Universitas Buddhi Dharma.</li>
              <li>Nomor Induk Mahasiswa (NIM) di bawah ini dikodekan dalam format standar Code 39 untuk keperluan pemindaian.</li>
              <li>Apabila terdapat perbedaan data, hubungi petugas administrasi akademik untuk pembaruan.</li>
            </ol>
            <div class="barcode-box">
              ${buildCode39Svg(student.nim)}
              <div class="barcode-caption">${safeNim}</div>
            </div>
          </div>
          <div class="card-footer">
            <span class="footer-brand"><img class="footer-logo" alt="" src="data:image/png;base64,${safeLogo}"/>Administrasi Akademik</span>
            <span>NIM ${safeNim}</span>
          </div>
        </div>
      </div>
    </section>
  </main>

  <div class="print-note">Atur skala cetak ke 100% (Actual Size) untuk mempertahankan ukuran fisik CR80 (85,6 &times; 54 mm).</div>
</body>
</html>`;
}

async function loadEmblemBase64(): Promise<string> {
  const emblem = Asset.fromModule(require('@/assets/images/ubd-emblem.png'));
  if (Platform.OS === 'web') {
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
  const asset = Platform.OS === 'android' && !emblem.uri.includes(':') ? new Asset(emblem) : emblem;
  await asset.downloadAsync();
  if (!asset.localUri) throw new Error('Logo UBD belum tersedia.');
  return new File(asset.localUri).base64();
}

export async function printStudentCard(student: Student, photoBase64?: string | null) {
  const logoBase64 = await loadEmblemBase64();
  const html = buildStudentCardHtml(student, logoBase64, photoBase64);

  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    const previousTitle = document.title;
    const printTitle = `KTM-${student.nim}`;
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
          await Promise.all(
            Array.from(frameDoc.images).map((img) =>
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
        reject(new Error('Dokumen cetak KTM belum dapat disiapkan.'));
      };
      iframe.srcdoc = html;
      document.body.appendChild(iframe);
    });
    return;
  }

  await Print.printAsync({ html });
}
