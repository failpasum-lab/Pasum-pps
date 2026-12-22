import ExcelJS from 'exceljs';

export interface WorkbookRoom {
  code: string;
  title: string;
  driveTitle: string;
  fullName: string;
  mainBlock: string;
  pic: string;
  desc: string;
  status: 'Aktif' | 'Penyelenggaraan';
  maintNote: string;
}

export interface WorkbookPicContact {
  email: string;
  phone: string;
  backupPic: string;
  notes: string;
}

export interface WorkbookChecklistItem {
  id: string;
  category: string;
  title: string;
  owner: string;
  priority: 'Tinggi' | 'Sederhana' | 'Rendah';
  description: string;
  done: boolean;
}

export interface WorkbookInput {
  rooms: WorkbookRoom[];
  allPics: string[];
  blockOrder: string[];
  picContacts: Record<string, WorkbookPicContact>;
  checklist: WorkbookChecklistItem[];
  requireApproval: boolean;
  generatedBy: string;
  generatedAt: string;
}

const NAVY = 'FF0F2942';
const NAVY_SUB = 'FF1B446C';
const EMERALD = 'FF047857';
const AMBER_HEADER = 'FFB45309';
const VIOLET = 'FF5B21B6';
const SLATE_HEADER = 'FF334155';
const INPUT_FILL = 'FFFFFBEB'; // soft amber = perlu diisi
const OK_FILL = 'FFECFDF5'; // soft green = lengkap
const ZEBRA_FILL = 'FFF8FAFC';
const BORDER_COLOR = 'FFCBD5E1';

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: BORDER_COLOR } },
  left: { style: 'thin', color: { argb: BORDER_COLOR } },
  bottom: { style: 'thin', color: { argb: BORDER_COLOR } },
  right: { style: 'thin', color: { argb: BORDER_COLOR } },
};

function styleHeaderRow(row: ExcelJS.Row, bgArgb: string, height = 28): void {
  row.height = height;
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10, name: 'Calibri' };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = THIN_BORDER;
  });
}

function setDataValidationList(
  ws: ExcelJS.Worksheet,
  cellRef: string,
  options: string[],
  allowBlank = true
): void {
  const formula = `"${options.map((o) => o.replace(/"/g, '')).join(',')}"`;
  ws.getCell(cellRef).dataValidation = {
    type: 'list',
    allowBlank,
    formulae: [formula],
    showErrorMessage: true,
    errorTitle: 'Nilai tidak sah',
    error: 'Sila pilih nilai daripada senarai dropdown.',
  };
}

function extractPax(desc: string): number | null {
  const m = String(desc || '').match(/(\d+)\s*pax/i);
  return m ? parseInt(m[1], 10) : null;
}

function hasFac(desc: string, rx: RegExp, excludeRx?: RegExp): string {
  if (!desc) return '';
  if (excludeRx && excludeRx.test(desc)) return 'Tidak';
  return rx.test(desc) ? 'Ya' : '';
}

function shortPic(pic: string): string {
  if (pic.includes('ZUBIR')) return 'En. Zubir / 31';
  if (pic.includes('SYAMIEL')) return 'En. Syamiel / 30';
  if (pic.includes('HAFIZI')) return 'En. Hafizi / 55';
  if (pic.includes('SEEMANDASS')) return 'Seemandass & Hasri / 48,54';
  if (pic.includes('ILLZAM')) return 'En. Illzam / 64';
  return pic;
}

export async function buildDataCollectionWorkbook(
  input: WorkbookInput
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Pasum@pps';
  wb.created = new Date();
  wb.modified = new Date();

  const withPax = input.rooms.filter((r) => extractPax(r.desc) !== null).length;
  const withFac = input.rooms.filter((r) =>
    /PROJECTOR|PROJEKTOR|KOMPUTER|LAYAR PUTIH|PA SYSTEM|MIKROFON|PAPAN PUTIH|WIFI|LAN|PENGHAWA DINGIN|Tiada Projektor|Tiada Komputer/i.test(
      r.desc
    )
  ).length;
  const picDone = input.allPics.filter((p) => Boolean(input.picContacts[p]?.email?.trim())).length;
  const checkDone = input.checklist.filter((c) => c.done).length;
  const totalPts = input.rooms.length * 2 + input.allPics.length + input.checklist.length;
  const pct = totalPts > 0 ? Math.round(((withPax + withFac + picDone + checkDone) / totalPts) * 100) : 0;

  // =========================================================
  // TAB 0: PANDUAN & RINGKASAN
  // =========================================================
  const guide = wb.addWorksheet('Panduan', {
    properties: { tabColor: { argb: NAVY } },
    views: [{ showGridLines: false }],
  });
  guide.columns = [
    { width: 4 },
    { width: 28 },
    { width: 22 },
    { width: 52 },
  ];

  guide.mergeCells('B2:D2');
  const titleCell = guide.getCell('B2');
  titleCell.value = 'SHEET PENGUMPULAN DATA — PASUM@PPS';
  titleCell.font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  guide.getRow(2).height = 38;

  guide.mergeCells('B3:D3');
  const subCell = guide.getCell('B3');
  subCell.value = `Sistem Tempahan Bilik Masa Nyata (55 Bilik) · Dijana oleh ${input.generatedBy} pada ${input.generatedAt}`;
  subCell.font = { size: 10, italic: true, color: { argb: 'FF334155' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  guide.getRow(3).height = 22;

  guide.getCell('B5').value = 'RINGKASAN KESEDIAAN SEMASA';
  guide.getCell('B5').font = { bold: true, size: 11, color: { argb: NAVY } };
  guide.mergeCells('B5:D5');

  const kpiHeader = guide.getRow(6);
  kpiHeader.values = ['', 'Komponen Data', 'Status Semasa', 'Sasaran / Nota'];
  ['B6', 'C6', 'D6'].forEach((ref) => {
    const c = guide.getCell(ref);
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY_SUB } };
    c.alignment = { vertical: 'middle', horizontal: ref === 'C6' ? 'center' : 'left' };
    c.border = THIN_BORDER;
  });
  kpiHeader.height = 24;

  const kpis: [string, string, string][] = [
    ['Kesediaan Keseluruhan', `${pct}%`, 'Lengkapkan semua sel kuning di helaian 1 hingga 7'],
    ['Kapasiti (pax) Bilik', `${withPax} / ${input.rooms.length}`, 'Isi di helaian 1_Senarai_55_Bilik'],
    ['Kemudahan Bilik', `${withFac} / ${input.rooms.length}`, 'Tandakan Ya/Tidak pada kolum kemudahan'],
    ['E-mel Rasmi PIC (@um.edu.my)', `${picDone} / ${input.allPics.length}`, 'Isi di helaian 2_Direktori_PIC'],
    ['Senarai Semak Pelancaran', `${checkDone} / ${input.checklist.length}`, 'Kemas kini status di helaian 7_Senarai_Semak'],
  ];
  kpis.forEach(([label, val, note], i) => {
    const r = guide.getRow(7 + i);
    r.values = ['', label, val, note];
    r.height = 21;
    r.getCell(2).font = { bold: true, size: 10 };
    r.getCell(3).font = { bold: true, size: 10, color: { argb: NAVY } };
    r.getCell(3).alignment = { horizontal: 'center', vertical: 'middle' };
    r.getCell(4).font = { size: 9.5, color: { argb: 'FF475569' } };
    [2, 3, 4].forEach((col) => {
      const c = r.getCell(col);
      c.border = THIN_BORDER;
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i % 2 === 0 ? 'FFFFFFFF' : ZEBRA_FILL } };
      c.alignment = { ...c.alignment, vertical: 'middle' };
    });
  });

  guide.getCell('B13').value = 'SENARAI HELAIAN DALAM FAIL INI';
  guide.getCell('B13').font = { bold: true, size: 11, color: { argb: NAVY } };
  guide.mergeCells('B13:D13');

  const tabHdr = guide.getRow(14);
  tabHdr.values = ['', 'Nama Helaian (Tab)', 'Pengisi Utama', 'Kegunaan Pengumpulan Data'];
  ['B14', 'C14', 'D14'].forEach((ref) => {
    const c = guide.getCell(ref);
    c.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SLATE_HEADER } };
    c.alignment = { vertical: 'middle', horizontal: 'left' };
    c.border = THIN_BORDER;
  });
  tabHdr.height = 24;

  const tabsInfo: [string, string, string][] = [
    ['1_Senarai_55_Bilik', 'PIC Blok & Admin', 'Kapasiti (pax), kemudahan (Projektor, PC, PA, dll.), status & nota selenggara. Boleh diimport semula ke aplikasi!'],
    ['2_Direktori_PIC', 'Admin & Ketua Blok', 'E-mel rasmi @um.edu.my, telefon/sambungan & pelulus gantian (backup). Boleh diimport semula ke aplikasi!'],
    ['3_Unit_Bahagian', 'Admin', 'Senarai rasmi Unit/Bahagian/Fakulti untuk penyeragaman laporan & dropdown.'],
    ['4_Kalendar_Cuti', 'Unit Akademik', 'Tarikh cuti umum, cuti semester, peperiksaan atau tarikh sekat bilik.'],
    ['5_Polisi_Tetapan', 'Pengurusan PASUM', 'Keputusan mod kelulusan (Manual vs Auto), had jam & tempoh awal tempahan.'],
    ['6_Jadual_Baseline', 'Unit Akademik', 'Jadual kuliah tetap sedia ada (berulang mingguan) sebelum sistem dibuka.'],
    ['7_Senarai_Semak', 'Admin & IT', 'Status tindakan persediaan pelancaran dan pemilik tugasan.'],
  ];
  tabsInfo.forEach(([name, owner, desc], i) => {
    const r = guide.getRow(15 + i);
    r.values = ['', name, owner, desc];
    r.height = 30;
    r.getCell(2).font = { bold: true, size: 10, color: { argb: NAVY } };
    r.getCell(3).font = { size: 9.5, color: { argb: 'FF334155' } };
    r.getCell(4).font = { size: 9.5, color: { argb: 'FF475569' } };
    [2, 3, 4].forEach((col) => {
      const c = r.getCell(col);
      c.border = THIN_BORDER;
      c.alignment = { vertical: 'middle', wrapText: true };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i % 2 === 0 ? 'FFFFFFFF' : ZEBRA_FILL } };
    });
  });

  guide.getCell('B23').value = 'PETUNJUK WARNA & CARA IMPORT SEMULA';
  guide.getCell('B23').font = { bold: true, size: 11, color: { argb: NAVY } };
  guide.mergeCells('B23:D23');

  const legendItems: [string, string, string][] = [
    ['Sel Kuning Lembut', INPUT_FILL, 'Medan kosong yang PERLU DIISI oleh PIC / Admin / Unit Akademik.'],
    ['Sel Hijau Lembut', OK_FILL, 'Rekod sudah lengkap dan disahkan.'],
    ['Cara Guna Google Sheets', 'FFEFF6FF', 'Muat naik fail .xlsx ini ke Google Drive → buka dengan Google Sheets → kongsi kepada PIC untuk isi bersama.'],
    ['Cara Import ke Aplikasi', 'FFEFF6FF', 'Muat turun semula fail sebagai .xlsx → buka tab Senarai Data → Sheet Pengumpulan → Import Fail (.xlsx).'],
  ];
  legendItems.forEach(([lbl, fill, note], i) => {
    const r = guide.getRow(24 + i);
    r.values = ['', lbl, '', note];
    guide.mergeCells(`B${24 + i}:C${24 + i}`);
    r.height = 24;
    r.getCell(2).font = { bold: true, size: 9.5, color: { argb: NAVY } };
    r.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
    r.getCell(2).border = THIN_BORDER;
    r.getCell(3).border = THIN_BORDER;
    r.getCell(4).font = { size: 9.5, color: { argb: 'FF334155' } };
    r.getCell(4).border = THIN_BORDER;
    r.getCell(4).alignment = { vertical: 'middle', wrapText: true };
    r.getCell(2).alignment = { vertical: 'middle', indent: 1 };
  });

  // =========================================================
  // TAB 1: 1_Senarai_55_Bilik
  // =========================================================
  const wsRooms = wb.addWorksheet('1_Senarai_55_Bilik', {
    properties: { tabColor: { argb: 'FF1D4ED8' } },
    views: [{ state: 'frozen', xSplit: 2, ySplit: 1 }],
  });
  wsRooms.columns = [
    { header: 'Kod', key: 'code', width: 8 },
    { header: 'Nama Pendek', key: 'title', width: 20 },
    { header: 'Alias Drive', key: 'driveTitle', width: 20 },
    { header: 'MainBlock', key: 'mainBlock', width: 20 },
    { header: 'Nama Penuh Bilik', key: 'fullName', width: 32 },
    { header: 'Kapasiti (pax)', key: 'pax', width: 14 },
    { header: 'Projektor', key: 'proj', width: 11 },
    { header: 'Komputer', key: 'pc', width: 11 },
    { header: 'PA / Mikrofon', key: 'pa', width: 13 },
    { header: 'Layar Putih', key: 'screen', width: 12 },
    { header: 'Papan Putih', key: 'wb', width: 12 },
    { header: 'WiFi / LAN', key: 'wifi', width: 11 },
    { header: 'Penghawa Dingin', key: 'ac', width: 15 },
    { header: 'Kemudahan Lain / Catatan', key: 'other', width: 26 },
    { header: 'Status Bilik', key: 'status', width: 17 },
    { header: 'Nota Penyelenggaraan', key: 'maintNote', width: 24 },
    { header: 'PIC Bilik', key: 'pic', width: 38 },
    { header: 'Status Data (Auto)', key: 'dataStatus', width: 18 },
  ];
  styleHeaderRow(wsRooms.getRow(1), NAVY, 32);
  wsRooms.autoFilter = 'A1:R1';

  const yesNo = ['Ya', 'Tidak'];
  const statusList = ['Aktif', 'Penyelenggaraan'];

  input.rooms.forEach((rm, idx) => {
    const rowNum = idx + 2;
    const pax = extractPax(rm.desc);
    const proj = hasFac(rm.desc, /PROJE[CK]TOR/i, /Tiada Projektor/i);
    const pc = hasFac(rm.desc, /KOMPUTER/i, /Tiada Komputer/i);
    const pa = hasFac(rm.desc, /PA SYSTEM|MIKROFON/i);
    const screen = hasFac(rm.desc, /LAYAR PUTIH/i);
    const wbFac = hasFac(rm.desc, /PAPAN PUTIH/i);
    const wifi = hasFac(rm.desc, /WIFI|LAN/i);
    const ac = hasFac(rm.desc, /PENGHAWA DINGIN/i);

    const row = wsRooms.addRow({
      code: rm.code,
      title: rm.title,
      driveTitle: rm.driveTitle,
      mainBlock: rm.mainBlock,
      fullName: rm.fullName,
      pax: pax ?? '',
      proj,
      pc,
      pa,
      screen,
      wb: wbFac,
      wifi,
      ac,
      other: rm.desc || '',
      status: rm.status,
      maintNote: rm.maintNote || '',
      pic: rm.pic,
      dataStatus: {
        formula: `IF(AND(E${rowNum}<>"",F${rowNum}<>"",COUNTA(G${rowNum}:M${rowNum})>0),"Lengkap","Belum Lengkap")`,
      },
    });
    row.height = 22;

    row.eachCell((cell, colNumber) => {
      cell.border = THIN_BORDER;
      cell.font = { size: 9.5, name: 'Calibri' };
      cell.alignment = { vertical: 'middle', wrapText: colNumber === 5 || colNumber === 14 || colNumber === 16 || colNumber === 17 };

      if (colNumber === 1 || colNumber === 6 || (colNumber >= 7 && colNumber <= 13) || colNumber === 15 || colNumber === 18) {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      }

      const isMissingHighlight =
        (colNumber === 6 && pax === null) ||
        (colNumber >= 7 && colNumber <= 13 && !String(cell.value || '').trim()) ||
        (colNumber === 5 && !rm.fullName.trim());

      if (isMissingHighlight) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: INPUT_FILL } };
      } else if (colNumber === 18) {
        const isComplete = Boolean(rm.fullName.trim()) && pax !== null && Boolean(proj || pc || pa || screen || wbFac || wifi || ac);
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isComplete ? OK_FILL : INPUT_FILL } };
        cell.font = { bold: true, size: 9.5, color: { argb: isComplete ? EMERALD : AMBER_HEADER } };
      } else {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : ZEBRA_FILL } };
      }
    });

    setDataValidationList(wsRooms, `D${rowNum}`, input.blockOrder);
    ['G', 'H', 'I', 'J', 'K', 'L', 'M'].forEach((col) => {
      setDataValidationList(wsRooms, `${col}${rowNum}`, yesNo);
    });
    setDataValidationList(wsRooms, `O${rowNum}`, statusList);
    // PIC dropdown references tab 2 list to avoid 255-char inline formula limit
    wsRooms.getCell(`Q${rowNum}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [`='2_Direktori_PIC'!$A$2:$A$${input.allPics.length + 1}`],
    };
  });

  // =========================================================
  // TAB 2: 2_Direktori_PIC
  // =========================================================
  const wsPics = wb.addWorksheet('2_Direktori_PIC', {
    properties: { tabColor: { argb: EMERALD } },
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  wsPics.columns = [
    { header: 'Nama Penuh PIC', key: 'name', width: 42 },
    { header: 'Label Ringkas', key: 'short', width: 22 },
    { header: 'Bil. Bilik', key: 'count', width: 11 },
    { header: 'Blok Seliaan', key: 'blocks', width: 30 },
    { header: 'E-mel Rasmi (@um.edu.my)', key: 'email', width: 28 },
    { header: 'No. Telefon / Sambungan', key: 'phone', width: 22 },
    { header: 'Pelulus Gantian (Backup PIC)', key: 'backup', width: 34 },
    { header: 'Catatan / Waktu Bertugas', key: 'notes', width: 28 },
  ];
  styleHeaderRow(wsPics.getRow(1), EMERALD, 30);

  input.allPics.forEach((picName, idx) => {
    const info = input.picContacts[picName] || { email: '', phone: '', backupPic: '', notes: '' };
    const assigned = input.rooms.filter((r) => r.pic === picName);
    const blocks = Array.from(new Set(assigned.map((r) => r.mainBlock))).join(', ');
    const row = wsPics.addRow({
      name: picName,
      short: shortPic(picName),
      count: assigned.length,
      blocks,
      email: info.email || '',
      phone: info.phone || '',
      backup: info.backupPic || '',
      notes: info.notes || '',
    });
    row.height = 24;
    row.eachCell((cell, colNumber) => {
      cell.border = THIN_BORDER;
      cell.font = { size: 9.5, name: 'Calibri' };
      cell.alignment = { vertical: 'middle', horizontal: colNumber === 3 ? 'center' : 'left', wrapText: true };
      const needsInput =
        (colNumber === 5 && !info.email.trim()) ||
        (colNumber === 6 && !info.phone.trim()) ||
        (colNumber === 7 && !info.backupPic.trim());
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: needsInput ? INPUT_FILL : idx % 2 === 0 ? 'FFFFFFFF' : ZEBRA_FILL },
      };
    });
    wsPics.getCell(`G${idx + 2}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [`='2_Direktori_PIC'!$A$2:$A$${input.allPics.length + 1}`],
    };
  });

  // =========================================================
  // TAB 3: 3_Unit_Bahagian
  // =========================================================
  const wsUnits = wb.addWorksheet('3_Unit_Bahagian', {
    properties: { tabColor: { argb: AMBER_HEADER } },
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  wsUnits.columns = [
    { header: 'Kod Unit', key: 'code', width: 12 },
    { header: 'Nama Rasmi Unit / Bahagian', key: 'name', width: 34 },
    { header: 'Ketua Unit', key: 'head', width: 26 },
    { header: 'E-mel Rasmi Unit (@um.edu.my)', key: 'email', width: 28 },
    { header: 'No. Sambungan / Tel.', key: 'phone', width: 18 },
    { header: 'Catatan', key: 'notes', width: 28 },
  ];
  styleHeaderRow(wsUnits.getRow(1), AMBER_HEADER, 28);

  const starterUnits = [
    ['U01', 'Bahagian Akademik', '', '', '', 'Contoh — sila sahkan'],
    ['U02', 'Unit Sains Komputer', '', '', '', 'Contoh — sila sahkan'],
    ['U03', 'Unit Matematik', '', '', '', 'Contoh — sila sahkan'],
    ['U04', 'Unit IT & Media', '', '', '', 'Contoh — sila sahkan'],
    ['U05', 'Pengurusan Blok / Pentadbiran', '', '', '', 'Contoh — sila sahkan'],
    ['U06', 'Unit Fizik', '', '', '', ''],
    ['U07', 'Unit Kimia', '', '', '', ''],
    ['U08', 'Unit Biologi', '', '', '', ''],
    ['U09', 'Unit Bahasa', '', '', '', ''],
  ];
  for (let i = 0; i < 20; i++) {
    const data = starterUnits[i] || [`U${String(i + 1).padStart(2, '0')}`, '', '', '', '', ''];
    const row = wsUnits.addRow(data);
    row.height = 21;
    row.eachCell((cell, colNumber) => {
      cell.border = THIN_BORDER;
      cell.font = { size: 9.5 };
      cell.alignment = { vertical: 'middle', horizontal: colNumber === 1 ? 'center' : 'left' };
      const emptyEditable = colNumber >= 2 && colNumber <= 5 && !String(cell.value || '').trim();
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: emptyEditable ? INPUT_FILL : i % 2 === 0 ? 'FFFFFFFF' : ZEBRA_FILL },
      };
    });
  }

  // =========================================================
  // TAB 4: 4_Kalendar_Cuti
  // =========================================================
  const wsCal = wb.addWorksheet('4_Kalendar_Cuti', {
    properties: { tabColor: { argb: VIOLET } },
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  wsCal.columns = [
    { header: 'Tarikh Mula (YYYY-MM-DD)', key: 'start', width: 22 },
    { header: 'Tarikh Tamat (YYYY-MM-DD)', key: 'end', width: 22 },
    { header: 'Jenis Sekatan', key: 'type', width: 20 },
    { header: 'Nama Cuti / Acara Khas', key: 'name', width: 34 },
    { header: 'Skop Bilik', key: 'scope', width: 22 },
    { header: 'Catatan', key: 'notes', width: 28 },
  ];
  styleHeaderRow(wsCal.getRow(1), VIOLET, 28);
  const calTypes = ['Cuti Umum', 'Cuti Semester', 'Peperiksaan', 'Acara Khas', 'Penyelenggaraan'];
  const calScopes = ['Semua 55 Bilik', ...input.blockOrder, 'Bilik Tertentu'];

  const sampleCal = [
    ['2026-12-25', '2026-12-25', 'Cuti Umum', 'Hari Krismas (Contoh)', 'Semua 55 Bilik', 'Sahkan senarai cuti rasmi 2026/2027'],
    ['2027-01-01', '2027-01-01', 'Cuti Umum', 'Tahun Baru (Contoh)', 'Semua 55 Bilik', ''],
  ];
  for (let i = 0; i < 20; i++) {
    const r = wsCal.addRow(sampleCal[i] || ['', '', '', '', 'Semua 55 Bilik', '']);
    r.height = 21;
    r.eachCell((cell, colNumber) => {
      cell.border = THIN_BORDER;
      cell.font = { size: 9.5 };
      cell.alignment = { vertical: 'middle', horizontal: colNumber <= 3 ? 'center' : 'left' };
      const empty = colNumber <= 4 && !String(cell.value || '').trim();
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: empty ? INPUT_FILL : i % 2 === 0 ? 'FFFFFFFF' : ZEBRA_FILL },
      };
    });
    setDataValidationList(wsCal, `C${i + 2}`, calTypes);
    setDataValidationList(wsCal, `E${i + 2}`, calScopes);
  }

  // =========================================================
  // TAB 5: 5_Polisi_Tetapan
  // =========================================================
  const wsPolicy = wb.addWorksheet('5_Polisi_Tetapan', {
    properties: { tabColor: { argb: 'FF0E7490' } },
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  wsPolicy.columns = [
    { header: 'Kod', key: 'code', width: 10 },
    { header: 'Perkara Polisi', key: 'topic', width: 32 },
    { header: 'Cadangan Lalai Sistem', key: 'defaultVal', width: 28 },
    { header: 'Keputusan Rasmi (Isi Di Sini)', key: 'decision', width: 28 },
    { header: 'Disahkan Oleh', key: 'approver', width: 24 },
    { header: 'Tarikh Sah', key: 'date', width: 16 },
    { header: 'Catatan', key: 'notes', width: 28 },
  ];
  styleHeaderRow(wsPolicy.getRow(1), 'FF0E7490', 28);

  const policies: [string, string, string, string][] = [
    ['P01', 'Mod pengesahan tempahan', input.requireApproval ? 'Manual (PIC sahkan)' : 'Automatik (Terus Disahkan)', 'Tentukan jika bilik tertentu perlu pengesahan berbeza'],
    ['P02', 'Tempoh notis awal minimum', 'Sekurang-kurangnya 2 hari bekerja', 'cth: 1 hari / 2 hari / boleh hari sama'],
    ['P03', 'Had maksimum jam / tempahan', '4 jam setiap sesi', 'Kecuali Dewan / bengkel rasmi'],
    ['P04', 'Had tempahan ke hadapan', 'Maksimum 1 semester (14 minggu)', 'Untuk siri tempahan Weekly'],
    ['P05', 'Waktu operasi tempahan', '08:00 – 18:00 (Isn–Aha)', 'Sahkan jika ada slot malam 18:00–22:00'],
    ['P06', 'Peraturan batal / ubah tempahan', 'Pemohon boleh batal sebelum tarikh', 'Tetapkan jika perlu kelulusan PIC'],
    ['P07', 'Akaun dibenarkan menempah', '@um.edu.my & @siswa.um.edu.my', 'Sahkan jika pelajar dibenarkan atau staf sahaja'],
    ['P08', 'Notifikasi e-mel automatik', 'Aktif kepada PIC & Pemohon', 'Sahkan alamat penghantar rasmi'],
    ['P09', 'Jadual sandaran data (backup)', 'Harian / Mingguan (JSON & CSV)', 'Tentukan lokasi simpanan sandaran rasmi'],
  ];
  policies.forEach(([code, topic, def, notes], idx) => {
    const r = wsPolicy.addRow([code, topic, def, '', '', '', notes]);
    r.height = 24;
    r.eachCell((cell, colNumber) => {
      cell.border = THIN_BORDER;
      cell.font = { size: 9.5 };
      cell.alignment = { vertical: 'middle', horizontal: colNumber === 1 ? 'center' : 'left', wrapText: true };
      const isInput = colNumber >= 4 && colNumber <= 6;
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: isInput ? INPUT_FILL : idx % 2 === 0 ? 'FFFFFFFF' : ZEBRA_FILL },
      };
    });
  });

  // =========================================================
  // TAB 6: 6_Jadual_Baseline
  // =========================================================
  const wsBase = wb.addWorksheet('6_Jadual_Baseline', {
    properties: { tabColor: { argb: 'FF4F46E5' } },
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  wsBase.columns = [
    { header: 'Tarikh Mula (YYYY-MM-DD)', key: 'start', width: 20 },
    { header: 'Tarikh Akhir (YYYY-MM-DD)', key: 'end', width: 20 },
    { header: 'Hari', key: 'day', width: 12 },
    { header: 'Nama Bilik', key: 'room', width: 22 },
    { header: 'Masa Mula (HH:MM)', key: 'stime', width: 16 },
    { header: 'Masa Tamat (HH:MM)', key: 'etime', width: 16 },
    { header: 'Tujuan / Kod Kursus', key: 'purpose', width: 30 },
    { header: 'Nama Pensyarah / Pemohon', key: 'pic', width: 24 },
    { header: 'E-mel (@um.edu.my)', key: 'email', width: 26 },
    { header: 'Unit / Bahagian', key: 'unit', width: 20 },
    { header: 'Catatan', key: 'notes', width: 22 },
  ];
  styleHeaderRow(wsBase.getRow(1), 'FF4F46E5', 28);
  const days = ['Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu', 'Ahad'];
  for (let i = 0; i < 30; i++) {
    const sample =
      i === 0
        ? ['2027-01-04', '2027-04-16', 'Isnin', 'KBT 1', '09:00', '11:00', 'Contoh: Kuliah Asas Komputer', 'Dr. Amir', 'amir@um.edu.my', 'Unit Sains Komputer', 'Padam baris contoh ini']
        : Array(11).fill('');
    const r = wsBase.addRow(sample);
    r.height = 21;
    r.eachCell((cell, colNumber) => {
      cell.border = THIN_BORDER;
      cell.font = { size: 9.5 };
      cell.alignment = { vertical: 'middle', horizontal: colNumber <= 6 ? 'center' : 'left' };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: i === 0 ? 'FFEFF6FF' : INPUT_FILL },
      };
    });
    setDataValidationList(wsBase, `C${i + 2}`, days);
    wsBase.getCell(`D${i + 2}`).dataValidation = {
      type: 'list',
      allowBlank: true,
      formulae: [`='1_Senarai_55_Bilik'!$B$2:$B$${input.rooms.length + 1}`],
    };
  }

  // =========================================================
  // TAB 7: 7_Senarai_Semak
  // =========================================================
  const wsChk = wb.addWorksheet('7_Senarai_Semak', {
    properties: { tabColor: { argb: SLATE_HEADER } },
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  wsChk.columns = [
    { header: 'ID', key: 'id', width: 8 },
    { header: 'Kategori', key: 'cat', width: 22 },
    { header: 'Perkara / Tindakan', key: 'title', width: 38 },
    { header: 'Pemilik', key: 'owner', width: 20 },
    { header: 'Keutamaan', key: 'priority', width: 13 },
    { header: 'Status', key: 'status', width: 13 },
    { header: 'Tarikh Sasaran', key: 'due', width: 16 },
    { header: 'Catatan', key: 'desc', width: 40 },
  ];
  styleHeaderRow(wsChk.getRow(1), SLATE_HEADER, 28);

  input.checklist.forEach((c, idx) => {
    const r = wsChk.addRow([
      c.id,
      c.category,
      c.title,
      c.owner,
      c.priority,
      c.done ? 'Selesai' : 'Belum',
      '',
      c.description,
    ]);
    r.height = 28;
    r.eachCell((cell, colNumber) => {
      cell.border = THIN_BORDER;
      cell.font = { size: 9.5 };
      cell.alignment = {
        vertical: 'middle',
        horizontal: colNumber === 1 || colNumber === 5 || colNumber === 6 || colNumber === 7 ? 'center' : 'left',
        wrapText: true,
      };
      if (colNumber === 6) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: c.done ? OK_FILL : INPUT_FILL } };
        cell.font = { bold: true, size: 9.5, color: { argb: c.done ? EMERALD : AMBER_HEADER } };
      } else if (colNumber === 7) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: INPUT_FILL } };
      } else {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: idx % 2 === 0 ? 'FFFFFFFF' : ZEBRA_FILL } };
      }
    });
    setDataValidationList(wsChk, `E${idx + 2}`, ['Tinggi', 'Sederhana', 'Rendah']);
    setDataValidationList(wsChk, `F${idx + 2}`, ['Belum', 'Selesai']);
  });

  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}

export interface ParsedWorkbookImport {
  roomUpdates: Record<
    string,
    {
      mainBlock?: string;
      fullName?: string;
      pic?: string;
      desc?: string;
      status?: 'Aktif' | 'Penyelenggaraan';
      maintNote?: string;
    }
  >;
  picUpdates: Record<
    string,
    {
      email: string;
      phone: string;
      backupPic: string;
      notes: string;
    }
  >;
  roomsUpdated: number;
  picsUpdated: number;
}

function cellText(v: ExcelJS.CellValue): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'object') {
    if ('text' in v && typeof v.text === 'string') return v.text.trim();
    if ('result' in v && v.result !== undefined && v.result !== null) return String(v.result).trim();
    if ('richText' in v && Array.isArray(v.richText)) {
      return v.richText.map((t) => t.text).join('').trim();
    }
  }
  return String(v).trim();
}

export async function parseDataCollectionWorkbook(
  buffer: Buffer,
  validRooms: Record<string, { code: string; mainBlock: string }>,
  blockOrder: string[],
  validPics: string[]
): Promise<ParsedWorkbookImport> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer as unknown as ExcelJS.Buffer);

  const codeToTitle = new Map<string, string>();
  Object.entries(validRooms).forEach(([title, meta]) => {
    codeToTitle.set(meta.code.toLowerCase(), title);
  });

  const roomUpdates: ParsedWorkbookImport['roomUpdates'] = {};
  let roomsUpdated = 0;

  const wsRooms = wb.getWorksheet('1_Senarai_55_Bilik');
  if (wsRooms) {
    wsRooms.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const code = cellText(row.getCell(1).value).toLowerCase();
      const rawTitle = cellText(row.getCell(2).value);
      const matchedTitle = validRooms[rawTitle] ? rawTitle : codeToTitle.get(code);
      if (!matchedTitle) return;

      const mainBlock = cellText(row.getCell(4).value);
      const fullName = cellText(row.getCell(5).value);
      const paxRaw = cellText(row.getCell(6).value).replace(/[^\d]/g, '');

      const facChecks: [number, string, string][] = [
        [7, 'PROJECTOR', 'Tiada Projektor'],
        [8, 'KOMPUTER', 'Tiada Komputer'],
        [9, 'PA SYSTEM / MIKROFON', ''],
        [10, 'LAYAR PUTIH', ''],
        [11, 'PAPAN PUTIH', ''],
        [12, 'WIFI / LAN', ''],
        [13, 'PENGHAWA DINGIN', ''],
      ];
      const parts: string[] = [];
      if (paxRaw) parts.push(`${paxRaw} pax`);
      for (const [colIdx, yesLbl, noLbl] of facChecks) {
        const val = cellText(row.getCell(colIdx).value).toLowerCase();
        if (val === 'ya' || val === 'yes' || val === 'ada') parts.push(yesLbl);
        else if ((val === 'tidak' || val === 'no' || val === 'tiada') && noLbl) parts.push(noLbl);
      }

      const other = cellText(row.getCell(14).value);
      const finalDesc =
        parts.length > 0
          ? parts.join(' · ')
          : other;

      const rawStatus = cellText(row.getCell(15).value);
      const maintNote = cellText(row.getCell(16).value);
      const rawPic = cellText(row.getCell(17).value);

      const ov: ParsedWorkbookImport['roomUpdates'][string] = {};
      if (mainBlock && blockOrder.includes(mainBlock)) ov.mainBlock = mainBlock;
      if (fullName) ov.fullName = fullName;
      if (finalDesc) ov.desc = finalDesc;
      if (rawStatus === 'Aktif' || rawStatus === 'Penyelenggaraan') ov.status = rawStatus;
      if (maintNote !== undefined) ov.maintNote = maintNote;
      if (rawPic && validPics.includes(rawPic)) ov.pic = rawPic;

      if (Object.keys(ov).length > 0) {
        roomUpdates[matchedTitle] = ov;
        roomsUpdated++;
      }
    });
  }

  const picUpdates: ParsedWorkbookImport['picUpdates'] = {};
  let picsUpdated = 0;
  const wsPics = wb.getWorksheet('2_Direktori_PIC');
  if (wsPics) {
    wsPics.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const picName = cellText(row.getCell(1).value);
      if (!picName || !validPics.includes(picName)) return;
      const email = cellText(row.getCell(5).value);
      const phone = cellText(row.getCell(6).value);
      const backupPic = cellText(row.getCell(7).value);
      const notes = cellText(row.getCell(8).value);
      if (email || phone || backupPic || notes) {
        picUpdates[picName] = { email, phone, backupPic, notes };
        picsUpdated++;
      }
    });
  }

  return { roomUpdates, picUpdates, roomsUpdated, picsUpdated };
}
