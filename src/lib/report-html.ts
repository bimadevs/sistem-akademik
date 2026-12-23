import type { Report } from './api';

const dateTime = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Asia/Jakarta' });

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
  // Reserve extra lines for wide glyphs and unbroken text so rows stay inside the fixed A4 page.
  const pages: (Report['rows'][number] & { number: number })[][] = [[]];
  let available = 26;
  for (const [index, row] of report.rows.entries()) {
    const lines = Math.max(1, Math.ceil([...row.name].length / 27), Math.ceil([...row.faculty.name].length / 19),
      Math.ceil(row.nim.length / 18));
    const units = Math.max(2, lines + 1);
    if (units > available) {
      pages.push([]);
      available = 38;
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
        <colgroup><col style="width:8%"><col style="width:22%"><col style="width:33%"><col style="width:15%"><col style="width:22%"></colgroup>
        <thead><tr><th scope="col">No.</th><th scope="col">NIM</th><th scope="col">Nama mahasiswa</th><th scope="col">Jenis kelamin</th><th scope="col">Fakultas</th></tr></thead>
        <tbody>${page.map((row) => `<tr><td>${row.number}</td><td>${escape(row.nim)}</td><td>${escape(row.name)}</td>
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
      .context { display: grid; grid-template-columns: 1fr 1fr; gap: 2mm 4mm; margin-bottom: 5mm; }
      table { border-collapse: collapse; table-layout: fixed; width: 100%; }
      th,td { text-align: left; vertical-align: top; border-bottom: 0.3mm solid #e5d9dc; padding: 1.7mm; overflow-wrap: anywhere; }
      th { color: #771e36; background: #f3e2e8; }
      thead { display: table-header-group; }
      tr { break-inside: avoid; page-break-inside: avoid; }
      footer { position: absolute; bottom: 0; right: 0; color: #62545a; font-size: 9pt; }
    </style></head><body>${body}</body></html>`;
}
