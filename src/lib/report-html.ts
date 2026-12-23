import type { Report } from './api';

const dateTime = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
const emptyPhoto = `<svg class="portrait" role="img" aria-label="Foto profil kosong" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <circle cx="12" cy="12" r="12" fill="#eee9eb"/><path fill="#62545a" d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 18c0-2.7 5.3-4 8-4s8 1.3 8 4v2H4Z"/>
</svg>`;

function escape(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character] ?? character);
}

export function reportFileName(generatedAt: string) {
  const parts = new Intl.DateTimeFormat('en', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Jakarta',
  }).formatToParts(new Date(generatedAt));
  const part = (name: Intl.DateTimeFormatPartTypes) => parts.find((entry) => entry.type === name)?.value;
  return `Laporan-Mahasiswa-${part('year')}-${part('month')}-${part('day')}.pdf`;
}

export function buildReportHtml(report: Report, logoBase64: string) {
  // Budget in 10 pt text line heights, including room for the fixed photo cell and wide glyphs.
  const pages: (Report['rows'][number] & { number: number })[][] = [[]];
  let available = 40;
  for (const [index, row] of report.rows.entries()) {
    const lines = Math.max(1, Math.ceil([...row.name].length / 14), Math.ceil([...row.faculty.name].length / 11),
      Math.ceil(row.nim.length / 16));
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
  const context = `<div class="context"><div>Cakupan: <strong>${escape(report.faculty?.name ?? 'Semua fakultas')}</strong></div>
    <div>Dibuat: ${escape(dateTime.format(new Date(report.generatedAt)))} WIB</div>
    <div>Jumlah mahasiswa: <strong>${report.total}</strong></div></div>`;
  const body = pages.map((page, index) => `
    <section>
      ${index === 0 ? header + context : '<div class="continued">Laporan Data Mahasiswa · UBD</div>'}
      <table>
        <colgroup><col style="width:6%"><col style="width:9%"><col style="width:20%"><col style="width:29%"><col style="width:13%"><col style="width:23%"></colgroup>
        <thead><tr><th scope="col">No.</th><th scope="col">Foto</th><th scope="col">NIM</th><th scope="col">Nama mahasiswa</th><th scope="col">Jenis kelamin</th><th scope="col">Fakultas</th></tr></thead>
        <tbody>${page.map((row) => `<tr><td>${row.number}</td><td>${row.photoBase64
          ? `<img class="portrait" alt="Foto mahasiswa" src="data:image/jpeg;base64,${escape(row.photoBase64)}"/>`
          : emptyPhoto}</td><td>${escape(row.nim)}</td><td>${escape(row.name)}</td>
          <td>${row.gender === 'PRIA' ? 'Pria' : 'Wanita'}</td><td>${escape(row.faculty.name)}</td></tr>`).join('')}</tbody>
      </table>
      <footer>Halaman ${index + 1} dari ${pages.length}</footer>
    </section>`).join('');

  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan Data Mahasiswa</title>
    <style>
      @page { size: A4 portrait; margin: 15mm; }
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; color: #251d20; background: #fff; }
      body { font: 10pt/1.35 Arial, sans-serif; }
      section { position: relative; min-height: 264mm; padding-bottom: 8mm; }
      section + section { break-before: page; page-break-before: always; }
      header { display: flex; align-items: center; gap: 5mm; margin-bottom: 6mm; }
      header img { width: 18mm; height: 18mm; object-fit: contain; }
      h1 { margin: 1mm 0 0; font-size: 20pt; color: #771e36; }
      .university,.continued { color: #771e36; font-weight: 700; }
      .continued { margin-bottom: 5mm; }
      .context { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2mm 4mm; margin-bottom: 5mm; overflow-wrap: anywhere; }
      table { border-collapse: collapse; table-layout: fixed; width: 100%; }
      th,td { text-align: left; vertical-align: top; border-bottom: 0.3mm solid #e5d9dc; padding: 1.7mm; overflow-wrap: anywhere; }
      th { color: #771e36; background: #f3e2e8; }
      .portrait { display: block; width: 12mm; height: 12mm; object-fit: cover; border-radius: 50%; }
      thead { display: table-header-group; }
      tr { break-inside: avoid; page-break-inside: avoid; }
      footer { position: absolute; bottom: 0; right: 0; color: #62545a; font-size: 9pt; }
    </style></head><body>${body}</body></html>`;
}
