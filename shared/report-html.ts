export type ReportDocumentRow = {
  nim: string;
  name: string;
  gender: 'PRIA' | 'WANITA';
  faculty: { id: string; name: string };
  photoBase64: string | null;
};

export type ReportDocument = {
  generatedAt: string;
  total: number;
  faculty: { id: string; name: string } | null;
  rows: ReportDocumentRow[];
};

const dateTime = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Asia/Jakarta',
});
const shortDate = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
});
const emptyPhoto = `<svg class="portrait" role="img" aria-label="Foto profil kosong" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
  <circle cx="12" cy="12" r="12" fill="#e8e8ed"/><path fill="#86868b" d="M12 12a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6Zm-7.5 7.2c.9-2.8 4-4.2 7.5-4.2s6.6 1.4 7.5 4.2a11.9 11.9 0 0 1-15 0Z"/>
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

export function buildReportHtml(report: ReportDocument, logoBase64: string) {
  const scopeLabel = report.faculty?.name ?? 'Semua fakultas';
  const generated = new Date(report.generatedAt);
  const fullTimestamp = `${dateTime.format(generated)} WIB`;
  const compactDate = shortDate.format(generated);

  const maleCount = report.rows.filter((row) => row.gender === 'PRIA').length;
  const femaleCount = report.rows.filter((row) => row.gender === 'WANITA').length;
  const totalBase = report.total > 0 ? report.total : 0;
  const malePct = totalBase ? Math.round((maleCount / totalBase) * 100) : 0;
  const femalePct = totalBase ? 100 - malePct : 0;

  // Height budget in mm for A4 portrait (269 mm printable inside 14 mm top/bottom margins).
  const pages: (ReportDocumentRow & { number: number })[][] = [[]];
  let available = 192;
  for (const [index, row] of report.rows.entries()) {
    const lines = Math.max(
      1,
      Math.ceil([...row.name].length / 28),
      Math.ceil([...row.faculty.name].length / 22),
      Math.ceil(row.nim.length / 18),
    );
    const rowMm = Math.max(14.4, lines * 4.2 + 4.4);
    if (pages.at(-1)!.length > 0 && rowMm > available) {
      pages.push([]);
      available = 228;
    }
    pages.at(-1)!.push({ ...row, number: index + 1 });
    available -= rowMm;
  }

  const safeLogo = escape(logoBase64);
  const header = `<header>
    <div class="brand">
      <img class="logo" alt="Logo Universitas Buddhi Dharma" src="data:image/png;base64,${safeLogo}"/>
      <div class="brand-text">
        <h1>Laporan Data Mahasiswa</h1>
        <div class="university">Universitas Buddhi Dharma &middot; Administrasi Akademik</div>
      </div>
    </div>
    <div class="doc-meta">
      <div class="meta-label">Tanggal Cetak</div>
      <div class="meta-value">${escape(fullTimestamp)}</div>
    </div>
  </header>`;

  const summary = `<section class="summary-grid" aria-label="Ringkasan laporan">
    <div class="summary-card">
      <div class="summary-label">Cakupan Fakultas</div>
      <div class="summary-scope">${escape(scopeLabel)}</div>
    </div>
    <div class="summary-card summary-card-accent">
      <div class="summary-label">Total Mahasiswa</div>
      <div class="summary-metric summary-metric-primary">${report.total}</div>
      <div class="summary-sub">tercatat</div>
    </div>
    <div class="summary-card">
      <div class="summary-label">Pria</div>
      <div class="summary-metric">${maleCount}</div>
      <div class="summary-sub">${malePct}%</div>
    </div>
    <div class="summary-card">
      <div class="summary-label">Wanita</div>
      <div class="summary-metric">${femaleCount}</div>
      <div class="summary-sub">${femalePct}%</div>
    </div>
  </section>`;

  const continued = `<div class="continued">
    <div class="continued-brand">
      <img class="logo-sm" alt="" src="data:image/png;base64,${safeLogo}"/>
      <span>Laporan Data Mahasiswa &middot; Universitas Buddhi Dharma</span>
    </div>
    <span class="continued-meta">${escape(scopeLabel)} &middot; ${escape(compactDate)}</span>
  </div>`;

  const body = pages
    .map(
      (page, index) => `
    <div class="page">
      ${index === 0 ? header + summary : continued}
      <div class="table-wrap">
        <table>
          <colgroup>
            <col style="width:6%">
            <col style="width:9%">
            <col style="width:20%">
            <col style="width:30%">
            <col style="width:12%">
            <col style="width:23%">
          </colgroup>
          <thead>
            <tr>
              <th scope="col" class="col-center">No.</th>
              <th scope="col" class="col-center">Foto</th>
              <th scope="col">NIM</th>
              <th scope="col">Nama Mahasiswa</th>
              <th scope="col" class="col-center">Gender</th>
              <th scope="col">Fakultas</th>
            </tr>
          </thead>
          <tbody>${page
            .map(
              (row) => `<tr>
                <td class="col-center col-num">${row.number}</td>
                <td class="col-center">${
                  row.photoBase64
                    ? `<img class="portrait" alt="Foto mahasiswa" src="data:image/jpeg;base64,${escape(row.photoBase64)}"/>`
                    : emptyPhoto
                }</td>
                <td class="col-nim">${escape(row.nim)}</td>
                <td class="col-name">${escape(row.name)}</td>
                <td class="col-center">${
                  row.gender === 'PRIA'
                    ? '<span class="badge badge-pria">Pria</span>'
                    : '<span class="badge badge-wanita">Wanita</span>'
                }</td>
                <td class="col-faculty">${escape(row.faculty.name)}</td>
              </tr>`,
            )
            .join('')}</tbody>
        </table>
      </div>
      <footer>
        <span>Akademik UBD &middot; Universitas Buddhi Dharma &middot; ${escape(scopeLabel)}</span>
        <span class="page-num">Halaman ${index + 1} dari ${pages.length}</span>
      </footer>
    </div>`,
    )
    .join('');

  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Laporan Data Mahasiswa</title>
    <style>
      @page { size: A4 portrait; margin: 14mm 15mm; }
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; color: #1d1d1f; background: #ffffff; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, "Helvetica Neue", "Liberation Sans", "DejaVu Sans", Arial, sans-serif;
        font-size: 9pt;
        line-height: 1.38;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .page { position: relative; min-height: 265mm; padding-bottom: 10mm; }
      .page + .page { break-before: page; page-break-before: always; }

      /* Masthead (Page 1) */
      header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6mm;
        border-top: 1.2mm solid #0066cc;
        border-bottom: 0.45mm solid #d2d2d7;
        padding: 4mm 0 3.8mm;
        margin-bottom: 4.5mm;
      }
      .brand { display: flex; align-items: center; gap: 4mm; min-width: 0; }
      .logo { width: 16mm; height: 16mm; object-fit: contain; flex-shrink: 0; }
      .brand-text { min-width: 0; }
      h1 {
        margin: 0;
        font-size: 17.5pt;
        line-height: 1.15;
        font-weight: 700;
        color: #1d1d1f;
        letter-spacing: -0.02em;
      }
      .university {
        margin-top: 1mm;
        font-size: 8.8pt;
        font-weight: 600;
        color: #0066cc;
        letter-spacing: -0.005em;
      }
      .doc-meta { text-align: right; flex-shrink: 0; }
      .meta-label {
        font-size: 7.2pt;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #6e6e73;
      }
      .meta-value {
        margin-top: 0.8mm;
        font-size: 8.4pt;
        font-weight: 600;
        color: #1d1d1f;
        font-variant-numeric: tabular-nums;
      }

      /* Summary KPI Strip (Page 1) */
      .summary-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.85fr) 0.9fr 0.85fr 0.85fr;
        gap: 2.8mm;
        margin-bottom: 4.5mm;
      }
      .summary-card {
        background: #f5f5f7;
        border: 0.25mm solid #e5e5ea;
        border-radius: 2.2mm;
        padding: 2.6mm 3.4mm;
        overflow-wrap: anywhere;
      }
      .summary-card-accent {
        background: #e8f2fc;
        border-color: #c5ddf8;
      }
      .summary-label {
        font-size: 6.9pt;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #6e6e73;
      }
      .summary-scope {
        margin-top: 1.4mm;
        font-size: 9.8pt;
        line-height: 1.25;
        font-weight: 700;
        color: #1d1d1f;
      }
      .summary-metric {
        margin-top: 0.8mm;
        font-size: 13.5pt;
        line-height: 1.1;
        font-weight: 700;
        color: #1d1d1f;
        font-variant-numeric: tabular-nums;
      }
      .summary-metric-primary { color: #0066cc; }
      .summary-sub {
        margin-top: 0.6mm;
        font-size: 7.2pt;
        font-weight: 400;
        color: #6e6e73;
        font-variant-numeric: tabular-nums;
      }

      /* Running Header (Page 2..N) */
      .continued {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4mm;
        margin-bottom: 4.5mm;
        padding-bottom: 2.5mm;
        border-bottom: 0.45mm solid #0066cc;
      }
      .continued-brand {
        display: flex;
        align-items: center;
        gap: 2.4mm;
        font-size: 8.6pt;
        font-weight: 700;
        color: #1d1d1f;
      }
      .logo-sm { width: 6.5mm; height: 6.5mm; object-fit: contain; flex-shrink: 0; }
      .continued-meta {
        font-size: 7.8pt;
        font-weight: 600;
        color: #6e6e73;
        text-align: right;
        font-variant-numeric: tabular-nums;
      }

      /* Modern Framed Table */
      .table-wrap {
        border: 0.25mm solid #d2d2d7;
        border-radius: 2.2mm;
        overflow: hidden;
      }
      table { border-collapse: collapse; table-layout: fixed; width: 100%; }
      thead { display: table-header-group; }
      thead th {
        background: #1d1d1f;
        color: #ffffff;
        font-size: 7.4pt;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        text-align: left;
        padding: 2.5mm 2mm;
        border-bottom: none;
      }
      tbody tr { break-inside: avoid; page-break-inside: avoid; }
      tbody tr:nth-child(even) { background: #fafafc; }
      tbody td {
        padding: 2mm;
        vertical-align: middle;
        border-bottom: 0.2mm solid #e5e5ea;
        overflow-wrap: anywhere;
      }
      tbody tr:last-child td { border-bottom: none; }
      .col-center { text-align: center; }
      .col-num { color: #6e6e73; font-size: 8.2pt; font-variant-numeric: tabular-nums; }
      .col-nim {
        font-size: 8.4pt;
        font-weight: 600;
        color: #1d1d1f;
        font-variant-numeric: tabular-nums;
        letter-spacing: 0.01em;
      }
      .col-name { font-size: 8.8pt; font-weight: 600; color: #1d1d1f; line-height: 1.3; }
      .col-faculty { font-size: 8.4pt; color: #3a3a3c; line-height: 1.3; }

      .portrait {
        display: block;
        margin: 0 auto;
        width: 10.5mm;
        height: 10.5mm;
        object-fit: cover;
        border-radius: 50%;
        border: 0.25mm solid #d2d2d7;
        background: #f5f5f7;
      }

      /* Gender Pill Badges */
      .badge {
        display: inline-block;
        padding: 0.7mm 2.3mm;
        border-radius: 999px;
        font-size: 7.4pt;
        font-weight: 600;
        line-height: 1.25;
        white-space: nowrap;
      }
      .badge-pria {
        background: #e8f2fc;
        color: #0055b3;
        border: 0.2mm solid #c5ddf8;
      }
      .badge-wanita {
        background: #f5f5f7;
        color: #1d1d1f;
        border: 0.2mm solid #d2d2d7;
      }

      /* Two-Column Running Footer */
      footer {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 4mm;
        border-top: 0.25mm solid #e5e5ea;
        padding-top: 2mm;
        font-size: 7.8pt;
        color: #6e6e73;
      }
      .page-num {
        color: #1d1d1f;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
    </style></head><body>${body}</body></html>`;
}
