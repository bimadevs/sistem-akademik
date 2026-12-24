import type { Report } from './api';

const dateTime = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
});
const emptyPhoto = `<svg class="portrait" role="img" aria-label="Foto profil kosong" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <circle cx="12" cy="12" r="12" fill="#e8e8ed"/><path fill="#6e6e73" d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 18c0-2.7 5.3-4 8-4s8 1.3 8 4v2H4Z"/>
</svg>`;

function escape(value: string) {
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

export function reportFileName(generatedAt: string) {
  const parts = new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Jakarta',
  }).formatToParts(new Date(generatedAt));
  const part = (name: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === name)?.value;
  return `Laporan-Mahasiswa-${part('year')}-${part('month')}-${part('day')}.pdf`;
}

export function buildReportHtml(report: Report, logoBase64: string) {
  // Budget in 10 pt text line heights, including room for the fixed photo cell and wide glyphs.
  const pages: (Report['rows'][number] & { number: number })[][] = [[]];
  let available = 40;
  for (const [index, row] of report.rows.entries()) {
    const lines = Math.max(
      1,
      Math.ceil([...row.name].length / 14),
      Math.ceil([...row.faculty.name].length / 11),
      Math.ceil(row.nim.length / 16),
    );
    const units = Math.max(4, lines + 2);
    if (units > available) {
      pages.push([]);
      available = 50;
    }
    pages.at(-1)!.push({ ...row, number: index + 1 });
    available -= units;
  }

  const header = `<header><img alt="" src="data:image/png;base64,${escape(logoBase64)}"/>
    <div><div class="university">Universitas Buddhi Dharma</div><h1>Laporan Data Mahasiswa</h1></div></header>`;
  const context = `<dl class="context"><div><dt>Cakupan</dt><dd>${escape(report.faculty?.name ?? 'Semua fakultas')}</dd></div>
    <div><dt>Dibuat</dt><dd>${escape(dateTime.format(new Date(report.generatedAt)))} WIB</dd></div>
    <div><dt>Jumlah mahasiswa</dt><dd>${report.total}</dd></div></dl>`;
  const body = pages
    .map(
      (page, index) => `
    <section>
      ${index === 0 ? header + context : '<div class="continued">Laporan Data Mahasiswa · Universitas Buddhi Dharma</div>'}
      <table>
        <colgroup><col style="width:6%"><col style="width:9%"><col style="width:20%"><col style="width:29%"><col style="width:13%"><col style="width:23%"></colgroup>
        <thead><tr><th scope="col">No.</th><th scope="col">Foto</th><th scope="col">NIM</th><th scope="col">Nama mahasiswa</th><th scope="col">Jenis kelamin</th><th scope="col">Fakultas</th></tr></thead>
        <tbody>${page
          .map(
            (row) => `<tr><td>${row.number}</td><td>${
              row.photoBase64
                ? `<img class="portrait" alt="Foto mahasiswa" src="data:image/jpeg;base64,${escape(row.photoBase64)}"/>`
                : emptyPhoto
            }</td><td>${escape(row.nim)}</td><td>${escape(row.name)}</td>
          <td>${row.gender === 'PRIA' ? 'Pria' : 'Wanita'}</td><td>${escape(row.faculty.name)}</td></tr>`,
          )
          .join('')}</tbody>
      </table>
      <footer>Halaman ${index + 1} dari ${pages.length}</footer>
    </section>`,
    )
    .join('');

  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan Data Mahasiswa</title>
    <style>
      @page { size: A4 portrait; margin: 15mm; }
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; color: #1d1d1f; background: #fff; }
      body { font: 10pt/1.38 Arial, sans-serif; }
      section { position: relative; min-height: 264mm; padding-bottom: 8mm; }
      section + section { break-before: page; page-break-before: always; }
      header { display: flex; align-items: center; gap: 5mm; margin-bottom: 4.5mm; border-bottom: 0.7mm solid #0066cc; padding-bottom: 3.5mm; }
      header img { width: 18mm; height: 18mm; object-fit: contain; }
      h1 { margin: 1mm 0 0; font-size: 20pt; color: #1d1d1f; letter-spacing: -0.02em; }
      .university, .continued { color: #0066cc; font-weight: 700; }
      .continued { margin-bottom: 5mm; padding-bottom: 2.5mm; border-bottom: 0.45mm solid #0066cc; font-size: 9.5pt; }
      .context { display: grid; grid-template-columns: minmax(0, 1fr) 56mm 32mm; gap: 4mm; margin: 0 0 5mm; padding: 3.2mm 4mm;
        background: #f5f5f7; border-radius: 3mm; overflow-wrap: anywhere; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
      dt { color: #6e6e73; font-size: 8.5pt; margin-bottom: 0.5mm; }
      dd { font-weight: 700; color: #1d1d1f; margin: 0; font-variant-numeric: tabular-nums; }
      table { border-collapse: collapse; table-layout: fixed; width: 100%; }
      th, td { text-align: left; vertical-align: top; border-bottom: 0.2mm solid #e5e5ea; padding: 1.8mm; overflow-wrap: anywhere; }
      th { color: #1d1d1f; background: #f5f5f7; border-bottom: 0.35mm solid #1d1d1f; font-weight: 700; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
      td:nth-child(1), td:nth-child(3) { font-variant-numeric: tabular-nums; }
      .portrait { display: block; width: 12mm; height: 12mm; object-fit: cover; border-radius: 50%; border: 0.2mm solid #e5e5ea; }
      thead { display: table-header-group; }
      tr { break-inside: avoid; page-break-inside: avoid; }
      footer { position: absolute; bottom: 0; left: 0; right: 0; border-top: 0.2mm solid #e5e5ea; padding-top: 2mm;
        text-align: right; color: #6e6e73; font-size: 9pt; font-variant-numeric: tabular-nums; }
    </style></head><body>${body}</body></html>`;
}
