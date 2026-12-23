import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import type { Block, GramPanchayat, Scheme, WorkItem } from '../types/portal';

function respStr(w: WorkItem, ...keys: string[]): string {
  for (const key of keys) {
    const val = w.responses?.[key];
    if (val !== undefined && val !== null && val !== '') {
      return Array.isArray(val) ? val.join(', ') : String(val);
    }
  }
  return '';
}

function esc(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function captureHtmlInIsolatedIframe(htmlContent: string, widthPx = 1120): Promise<HTMLCanvasElement> {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-10000px';
  iframe.style.top = '0';
  iframe.style.width = `${widthPx}px`;
  iframe.style.height = '900px';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  document.body.appendChild(iframe);

  try {
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) {
      throw new Error('Unable to initialize PDF render frame.');
    }

    iframeDoc.open();
    iframeDoc.write(`<!doctype html>
<html lang="hi">
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    color: #0f172a;
    font-family: 'Noto Sans Devanagari', 'Inter', Arial, sans-serif;
    width: ${widthPx}px;
  }
  .pdf-page {
    padding: 20px 24px;
    background: #ffffff;
    color: #0f172a;
    width: ${widthPx}px;
  }
  table { border-collapse: collapse; width: 100%; }
  th, td { word-break: break-word; overflow-wrap: anywhere; }
</style>
</head>
<body>
  <div class="pdf-page">${htmlContent}</div>
</body>
</html>`);
    iframeDoc.close();

    // Wait briefly for Devanagari / Inter fonts if already cached by the browser
    if (iframeDoc.fonts?.ready) {
      await Promise.race([
        iframeDoc.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    }

    const target = iframeDoc.querySelector('.pdf-page') as HTMLElement | null;
    if (!target) {
      throw new Error('PDF page container missing.');
    }

    return await html2canvas(target, {
      scale: 1.5,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      windowWidth: widthPx,
    });
  } finally {
    document.body.removeChild(iframe);
  }
}

function appendCanvasToPdf(doc: jsPDF, canvas: HTMLCanvasElement, isFirstPage: boolean) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 8;
  const maxContentWidth = pageWidth - margin * 2;
  const maxContentHeight = pageHeight - margin * 2;

  let imgWidth = maxContentWidth;
  let imgHeight = (canvas.height * imgWidth) / canvas.width;

  if (imgHeight > maxContentHeight) {
    const ratio = maxContentHeight / imgHeight;
    imgHeight = maxContentHeight;
    imgWidth = imgWidth * ratio;
  }

  const xOffset = margin + (maxContentWidth - imgWidth) / 2;
  const imgData = canvas.toDataURL('image/jpeg', 0.94);

  if (!isFirstPage) {
    doc.addPage();
  }
  doc.addImage(imgData, 'JPEG', xOffset, margin, imgWidth, imgHeight);
}

interface PaginatedPdfOptions {
  headerHtml: string;
  tableHeadHtml: string;
  rowHtmlList: string[];
  tableFootHtml?: string;
  tableStyle?: string;
  rowsPerPage?: number;
  widthPx?: number;
  filename: string;
}

async function renderPaginatedTableToPdf({
  headerHtml,
  tableHeadHtml,
  rowHtmlList,
  tableFootHtml = '',
  tableStyle = 'width:100%;border-collapse:collapse;font-size:11px;',
  rowsPerPage = 16,
  widthPx = 1120,
  filename,
}: PaginatedPdfOptions) {
  const chunks: string[][] = [];
  if (rowHtmlList.length === 0) {
    chunks.push([]);
  } else {
    for (let i = 0; i < rowHtmlList.length; i += rowsPerPage) {
      chunks.push(rowHtmlList.slice(i, i + rowsPerPage));
    }
  }

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const totalPages = chunks.length;

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
    const isFirst = pageIdx === 0;
    const isLast = pageIdx === totalPages - 1;
    const pageRows = chunks[pageIdx].join('');
    const emptyRow =
      chunks[pageIdx].length === 0
        ? '<tr><td colspan="20" style="border:1px solid #cbd5e1;padding:12px;text-align:center;color:#64748b;">कोई डेटा उपलब्ध नहीं है (No data available)</td></tr>'
        : '';

    const pageHtml = `
      ${isFirst ? headerHtml : ''}
      <table style="${tableStyle}">
        <thead>${tableHeadHtml}</thead>
        <tbody>${pageRows || emptyRow}</tbody>
        ${isLast && tableFootHtml ? `<tfoot>${tableFootHtml}</tfoot>` : ''}
      </table>
      <div style="margin-top:8px;text-align:right;font-size:10px;color:#64748b;">
        पृष्ठ ${pageIdx + 1} / ${totalPages}
      </div>
    `;

    const canvas = await captureHtmlInIsolatedIframe(pageHtml, widthPx);
    appendCanvasToPdf(doc, canvas, isFirst);
  }

  doc.save(filename);
}

function buildRows(
  works: WorkItem[],
  schemes: Scheme[],
  blocks: Block[],
  gramPanchayats: GramPanchayat[]
) {
  const schemeMap = new Map(schemes.map((s) => [s.id, s.name]));
  const blockMap = new Map(blocks.map((b) => [b.id, b.name_hi || b.name_en]));
  const gpMap = new Map(gramPanchayats.map((g) => [g.id, g.name_hi || g.name_en]));

  const hasAgency = works.some((w) => w.scheme_id === 'SCH-07' || Boolean(respStr(w, 'agency')));
  return works.map((w, idx) => ({
    'क्र.': idx + 1,
    'ग्राम पंचायत का नाम': gpMap.get(w.gram_panchayat_id) || w.gram_panchayat_id,
    'कार्य का नाम': w.work_title,
    'ग्राम का नाम': respStr(w, 'village_name') || '-',
    'कार्य स्थल': respStr(w, 'work_site', 'implementing_agency') || '-',
    'प्रशासनिक स्वीकृति क्रमांक': respStr(w, 'admin_sanction_no', 'sanction_order_no') || '-',
    'प्रशासनिक स्वीकृति दिनांक': respStr(w, 'admin_sanction_date', 'admin_sanction_no_date', 'sanction_date') || '-',
    'कार्य प्रारंभ करने की तिथि': respStr(w, 'work_start_date', 'sanction_date') || '-',
    'कार्य की वर्तमान स्थिति': w.status,
    'पिछले 15 दिनों में भौतिक प्रगति (हाँ/नहीं)': respStr(w, 'physical_progress_15_days') || '-',
    'प्रगति नहीं होने/मंद का सटीक कारण': respStr(w, 'delay_reason', 'field_remarks') || '-',
    'कार्य प्रगति मूल्यांकन (भौतिक सत्यापन)':
      [respStr(w, 'work_progress_evaluation'), respStr(w, 'work_progress_evaluation_remark')]
        .filter(Boolean)
        .join(' — ') || '-',
    'गुणवत्ता मूल्यांकन (तकनीकी एवं गुणवत्ता परीक्षण)':
      [respStr(w, 'quality_evaluation'), respStr(w, 'quality_evaluation_remark')]
        .filter(Boolean)
        .join(' — ') || '-',
    'अंतिम मूल्यांकन (कार्य पूर्णता एवं अंतिम सत्यापन)':
      [respStr(w, 'final_evaluation'), respStr(w, 'final_evaluation_remark')]
        .filter(Boolean)
        .join(' — ') || '-',
    'आवश्यक कार्यवाही/जिम्मेदार अधिकारी': respStr(w, 'required_action_officer') || '-',
    'पूर्णता की लक्ष्य तिथि': respStr(w, 'target_completion_date') || '-',
    'फोटोग्राफ (जियोटैग)': w.attachments?.length ? `हाँ (${w.attachments.length})` : 'नहीं (0)',
    ...(hasAgency ? { 'एजेंसी': respStr(w, 'agency') || '-' } : {}),
    'Work ID': w.id,
    'योजना (Scheme)': schemeMap.get(w.scheme_id) || w.scheme_id,
    'विकासखंड (Block)': blockMap.get(w.block_id) || w.block_id,
    'अद्यतन दिनांक (Updated)': w.updated_at.slice(0, 10),
  }));
}

export function exportWorksToExcel(
  works: WorkItem[],
  schemes: Scheme[],
  blocks: Block[],
  gramPanchayats: GramPanchayat[],
  filename = 'ZP_Dantewada_Works_Report.xlsx'
) {
  const rows = buildRows(works, schemes, blocks, gramPanchayats);
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Works');
  XLSX.writeFile(wb, filename);
}

export async function exportWorksToPdf(
  works: WorkItem[],
  _schemes: Scheme[],
  _blocks: Block[],
  gramPanchayats: GramPanchayat[],
  title = 'जिला पंचायत दंतेवाड़ा – कार्य-वार विस्तृत पंजी (12 कॉलम)',
  filename = 'ZP_Dantewada_Works_Report.pdf'
) {
  const gpMap = new Map(gramPanchayats.map((g) => [g.id, g.name_hi || g.name_en]));

  const hasAgency = works.some((w) => w.scheme_id === 'SCH-07' || Boolean(respStr(w, 'agency')));
  const rowHtmlList = works.map(
    (w, idx) => `
      <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${idx + 1}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc(gpMap.get(w.gram_panchayat_id) || w.gram_panchayat_id)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;font-weight:600;">${esc(w.work_title)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc(respStr(w, 'village_name') || '—')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc(respStr(w, 'work_site', 'implementing_agency') || '—')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc(respStr(w, 'admin_sanction_no', 'sanction_order_no') || '—')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc(respStr(w, 'admin_sanction_date', 'admin_sanction_no_date', 'sanction_date') || '—')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc(respStr(w, 'work_start_date', 'sanction_date') || '—')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc(w.status)}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc(respStr(w, 'physical_progress_15_days') || '—')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc(respStr(w, 'delay_reason', 'field_remarks') || '—')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc([respStr(w, 'work_progress_evaluation'), respStr(w, 'work_progress_evaluation_remark')].filter(Boolean).join(' — ') || '—')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc([respStr(w, 'quality_evaluation'), respStr(w, 'quality_evaluation_remark')].filter(Boolean).join(' — ') || '—')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc([respStr(w, 'final_evaluation'), respStr(w, 'final_evaluation_remark')].filter(Boolean).join(' — ') || '—')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc(respStr(w, 'required_action_officer') || '—')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;">${esc(respStr(w, 'target_completion_date') || '—')}</td>
        <td style="border:1px solid #cbd5e1;padding:5px;text-align:center;">${w.attachments?.length ? `हाँ (${w.attachments.length})` : 'नहीं (0)'}</td>
        ${hasAgency ? `<td style="border:1px solid #cbd5e1;padding:5px;">${esc(respStr(w, 'agency') || '—')}</td>` : ''}
      </tr>`
  );

  const headerHtml = `
    <div style="margin-bottom:10px;">
      <h2 style="margin:0;font-size:17px;font-weight:700;color:#0f172a;">${esc(title)}</h2>
      <p style="margin:4px 0 0;font-size:11px;color:#475569;">
        Generated: ${esc(new Date().toLocaleString())} | कुल कार्य: ${works.length}
      </p>
    </div>
  `;

  const tableHeadHtml = `
    <tr style="background:#1e3a8a;color:#ffffff;">
      <th style="border:1px solid #1e3a8a;padding:6px;">क्र.</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">ग्राम पंचायत</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">कार्य का नाम</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">ग्राम</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">कार्य स्थल</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">स्वीकृति क्रमांक</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">स्वीकृति दिनांक</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">प्रारंभ तिथि</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">वर्तमान स्थिति</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">15 दिन प्रगति</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">विलंब कारण</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">कार्य प्रगति मूल्यांकन</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">गुणवत्ता मूल्यांकन</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">अंतिम मूल्यांकन</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">जिम्मेदार अधिकारी</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">लक्ष्य तिथि</th>
      <th style="border:1px solid #1e3a8a;padding:6px;">फोटोग्राफ</th>
      ${hasAgency ? '<th style="border:1px solid #1e3a8a;padding:6px;">एजेंसी</th>' : ''}
    </tr>
  `;

  await renderPaginatedTableToPdf({
    headerHtml,
    tableHeadHtml,
    rowHtmlList,
    tableStyle: 'width:100%;border-collapse:collapse;font-size:10px;',
    rowsPerPage: 12,
    widthPx: 1280,
    filename,
  });
}

export interface ConsolidatedSummaryRow {
  srNo: number | string;
  schemeNameHi: string;
  schemeNameEn: string;
  blockNameHi: string;
  gpNameHi: string;
  gpNameEn: string;
  total: number;
  completed: number;
  ongoing: number;
  notStarted: number;
  onHold: number;
}

export function exportConsolidatedToExcel(
  rows: ConsolidatedSummaryRow[],
  blockLabel: string,
  filename = 'ZP_Dantewada_Consolidated_Report.xlsx'
) {
  const sheetRows = rows.map((r) => ({
    'क्र.': r.srNo,
    'योजना का नाम': r.schemeNameHi,
    'जनपद पंचायत / ब्लॉक': r.blockNameHi,
    'ग्राम पंचायत का नाम': r.gpNameHi,
    'कुल स्वीकृत कार्य': r.total,
    'पूर्ण कार्य': r.completed,
    'प्रगतिरत कार्य': r.ongoing,
    'अप्रारंभ कार्य': r.notStarted,
    'विलंबित/रुके हुये कार्य': r.onHold,
    'फ़िल्टर (Block)': blockLabel,
  }));
  const ws = XLSX.utils.json_to_sheet(sheetRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Consolidated');
  XLSX.writeFile(wb, filename);
}

export async function exportConsolidatedToPdf(
  rows: ConsolidatedSummaryRow[],
  blockLabel: string,
  filename = 'ZP_Dantewada_Consolidated_Report.pdf'
) {
  const totals = rows.reduce(
    (acc, r) => ({
      total: acc.total + r.total,
      completed: acc.completed + r.completed,
      ongoing: acc.ongoing + r.ongoing,
      notStarted: acc.notStarted + r.notStarted,
      onHold: acc.onHold + r.onHold,
    }),
    { total: 0, completed: 0, ongoing: 0, notStarted: 0, onHold: 0 }
  );

  const rowHtmlList = rows.map(
    (r, idx) => `
      <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="border:1px solid #cbd5e1;padding:7px;text-align:center;">${esc(r.srNo)}</td>
        <td style="border:1px solid #cbd5e1;padding:7px;font-weight:600;">${esc(r.schemeNameHi)}</td>
        <td style="border:1px solid #cbd5e1;padding:7px;">${esc(r.blockNameHi)}</td>
        <td style="border:1px solid #cbd5e1;padding:7px;">${esc(r.gpNameHi)}</td>
        <td style="border:1px solid #cbd5e1;padding:7px;text-align:center;font-weight:700;">${r.total}</td>
        <td style="border:1px solid #cbd5e1;padding:7px;text-align:center;color:#15803d;font-weight:600;">${r.completed}</td>
        <td style="border:1px solid #cbd5e1;padding:7px;text-align:center;color:#1d4ed8;font-weight:600;">${r.ongoing}</td>
        <td style="border:1px solid #cbd5e1;padding:7px;text-align:center;">${r.notStarted}</td>
        <td style="border:1px solid #cbd5e1;padding:7px;text-align:center;color:#b45309;font-weight:600;">${r.onHold}</td>
      </tr>`
  );

  const headerHtml = `
    <div style="margin-bottom:12px;">
      <h2 style="margin:0;font-size:18px;font-weight:700;color:#0f172a;">
        जिला पंचायत दंतेवाड़ा – जनपद पंचायतवार / ग्राम पंचायतवार समेकित विवरण
      </h2>
      <p style="margin:4px 0 0;font-size:12px;color:#475569;">
        जनपद पंचायत / ब्लॉक: ${esc(blockLabel)} | Generated: ${esc(new Date().toLocaleString())}
      </p>
    </div>
  `;

  const tableHeadHtml = `
    <tr style="background:#1e3a8a;color:#ffffff;">
      <th style="border:1px solid #1e3a8a;padding:8px;">क्र.</th>
      <th style="border:1px solid #1e3a8a;padding:8px;text-align:left;">योजना का नाम</th>
      <th style="border:1px solid #1e3a8a;padding:8px;text-align:left;">जनपद पंचायत / ब्लॉक</th>
      <th style="border:1px solid #1e3a8a;padding:8px;text-align:left;">ग्राम पंचायत का नाम</th>
      <th style="border:1px solid #1e3a8a;padding:8px;">कुल स्वीकृत कार्य</th>
      <th style="border:1px solid #1e3a8a;padding:8px;">पूर्ण कार्य</th>
      <th style="border:1px solid #1e3a8a;padding:8px;">प्रगतिरत कार्य</th>
      <th style="border:1px solid #1e3a8a;padding:8px;">अप्रारंभ कार्य</th>
      <th style="border:1px solid #1e3a8a;padding:8px;">विलंबित/रुके हुये कार्य</th>
    </tr>
  `;

  const tableFootHtml = `
    <tr style="background:#f1f5f9;font-weight:700;">
      <td colspan="4" style="border:1px solid #cbd5e1;padding:8px;text-align:right;">कुल योग (Total)</td>
      <td style="border:1px solid #cbd5e1;padding:8px;text-align:center;">${totals.total}</td>
      <td style="border:1px solid #cbd5e1;padding:8px;text-align:center;color:#15803d;">${totals.completed}</td>
      <td style="border:1px solid #cbd5e1;padding:8px;text-align:center;color:#1d4ed8;">${totals.ongoing}</td>
      <td style="border:1px solid #cbd5e1;padding:8px;text-align:center;">${totals.notStarted}</td>
      <td style="border:1px solid #cbd5e1;padding:8px;text-align:center;color:#b45309;">${totals.onHold}</td>
    </tr>
  `;

  await renderPaginatedTableToPdf({
    headerHtml,
    tableHeadHtml,
    rowHtmlList,
    tableFootHtml,
    tableStyle: 'width:100%;border-collapse:collapse;font-size:12px;',
    rowsPerPage: 18,
    filename,
  });
}

export function exportBlockMonitoringToExcel(
  block: Block,
  blockGPs: GramPanchayat[],
  works: WorkItem[],
  schemes: Scheme[],
  blocks: Block[],
  gramPanchayats: GramPanchayat[],
  filename?: string
) {
  const gpRows = blockGPs.map((gp, idx) => {
    const gw = works.filter((w) => w.gram_panchayat_id === gp.id);
    const photoCount = gw.reduce(
      (sum, w) => sum + (w.attachments || []).filter((a) => a.file_type?.startsWith('image/')).length,
      0
    );
    const gpLabel = gp.name_en === gp.name_hi ? gp.name_hi : `${gp.name_en} (${gp.name_hi})`;
    return {
      'क्र.': idx + 1,
      'ग्राम पंचायत (Gram Panchayat)': gpLabel,
      'Total Works': gw.length,
      'Ongoing': gw.filter((w) => w.status === 'Ongoing').length,
      'Completed': gw.filter((w) => w.status === 'Completed').length,
      'Pending / On Hold': gw.filter((w) => w.status === 'Not Started' || w.status === 'On Hold').length,
      'Photos': photoCount,
    };
  });

  const wb = XLSX.utils.book_new();
  const gpSheet = XLSX.utils.json_to_sheet(gpRows);
  XLSX.utils.book_append_sheet(wb, gpSheet, 'GP Summary');

  if (works.length > 0) {
    const workRows = buildRows(works, schemes, blocks, gramPanchayats);
    const workSheet = XLSX.utils.json_to_sheet(workRows);
    XLSX.utils.book_append_sheet(wb, workSheet, 'Works');
  }

  XLSX.writeFile(wb, filename || `Block_${block.name_en}_Report.xlsx`);
}

export async function exportBlockMonitoringToPdf(
  block: Block,
  blockGPs: GramPanchayat[],
  works: WorkItem[],
  filename?: string
) {
  const gpStats = blockGPs.map((gp, idx) => {
    const gw = works.filter((w) => w.gram_panchayat_id === gp.id);
    const ongoing = gw.filter((w) => w.status === 'Ongoing').length;
    const completed = gw.filter((w) => w.status === 'Completed').length;
    const pending = gw.filter((w) => w.status === 'Not Started' || w.status === 'On Hold').length;
    const photos = gw.reduce(
      (sum, w) => sum + (w.attachments || []).filter((a) => a.file_type?.startsWith('image/')).length,
      0
    );
    const gpLabel = gp.name_en === gp.name_hi ? gp.name_hi : `${gp.name_en} (${gp.name_hi})`;
    return { srNo: idx + 1, gpLabel, total: gw.length, ongoing, completed, pending, photos };
  });

  const totals = gpStats.reduce(
    (acc, r) => ({
      total: acc.total + r.total,
      ongoing: acc.ongoing + r.ongoing,
      completed: acc.completed + r.completed,
      pending: acc.pending + r.pending,
      photos: acc.photos + r.photos,
    }),
    { total: 0, ongoing: 0, completed: 0, pending: 0, photos: 0 }
  );

  const rowHtmlList = gpStats.map(
    (r, idx) => `
      <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${r.srNo}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;font-weight:600;">${esc(r.gpLabel)}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;font-weight:700;">${r.total}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;color:#1d4ed8;">${r.ongoing}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;color:#15803d;">${r.completed}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;color:#b45309;">${r.pending}</td>
        <td style="border:1px solid #cbd5e1;padding:6px;text-align:center;">${r.photos}</td>
      </tr>`
  );

  const headerHtml = `
    <div style="margin-bottom:12px;">
      <h2 style="margin:0;font-size:18px;font-weight:700;color:#0f172a;">
        Block Monitoring Report – ${esc(block.name_en)} (${esc(block.name_hi)})
      </h2>
      <p style="margin:4px 0 0;font-size:12px;color:#475569;">
        Gram Panchayats: ${blockGPs.length} | Total Works: ${works.length} | Generated: ${esc(new Date().toLocaleString())}
      </p>
    </div>
  `;

  const tableHeadHtml = `
    <tr style="background:#1e3a8a;color:#ffffff;">
      <th style="border:1px solid #1e3a8a;padding:7px;">क्र.</th>
      <th style="border:1px solid #1e3a8a;padding:7px;text-align:left;">Gram Panchayat</th>
      <th style="border:1px solid #1e3a8a;padding:7px;">Total Works</th>
      <th style="border:1px solid #1e3a8a;padding:7px;">Ongoing</th>
      <th style="border:1px solid #1e3a8a;padding:7px;">Completed</th>
      <th style="border:1px solid #1e3a8a;padding:7px;">Pending / On Hold</th>
      <th style="border:1px solid #1e3a8a;padding:7px;">Photos</th>
    </tr>
  `;

  const tableFootHtml = `
    <tr style="background:#f1f5f9;font-weight:700;">
      <td colspan="2" style="border:1px solid #cbd5e1;padding:7px;text-align:right;">Total</td>
      <td style="border:1px solid #cbd5e1;padding:7px;text-align:center;">${totals.total}</td>
      <td style="border:1px solid #cbd5e1;padding:7px;text-align:center;color:#1d4ed8;">${totals.ongoing}</td>
      <td style="border:1px solid #cbd5e1;padding:7px;text-align:center;color:#15803d;">${totals.completed}</td>
      <td style="border:1px solid #cbd5e1;padding:7px;text-align:center;color:#b45309;">${totals.pending}</td>
      <td style="border:1px solid #cbd5e1;padding:7px;text-align:center;">${totals.photos}</td>
    </tr>
  `;

  await renderPaginatedTableToPdf({
    headerHtml,
    tableHeadHtml,
    rowHtmlList,
    tableFootHtml,
    tableStyle: 'width:100%;border-collapse:collapse;font-size:12px;',
    rowsPerPage: 20,
    filename: filename || `Block_${block.name_en}_Report.pdf`,
  });
}
