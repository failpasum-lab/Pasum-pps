import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  Save,
  Search,
  Upload,
} from 'lucide-react';
import {
  ChecklistItem,
  DataTab,
  PicContact,
  RequirementLevel,
  Room,
  RoomOverride,
  SchemaEntity,
} from '../types';
import {
  ALL_PICS,
  BLOCK_ORDER,
  DATA_DICTIONARY,
  FACILITY_OPTIONS,
} from '../data/masterData';
import {
  buildSqlSchema,
  downloadFile,
  escapeCsvCell,
  extractCapacityPax,
  getRoomCompleteness,
  hasFacilityInfo,
  shortPicLabel,
} from '../utils/bookingUtils';

interface DataRequirementsViewProps {
  activeTab: DataTab;
  rooms: Room[];
  picContacts: Record<string, PicContact>;
  onUpdatePicContact: (picName: string, next: PicContact) => void;
  checklist: ChecklistItem[];
  onToggleChecklist: (id: string) => void;
  onResetChecklist: () => void;
  onOpenRoomEdit: (roomTitle: string) => void;
  onImportRoomsCsv: (file: File) => void;
  onDownloadWorkbook: () => void;
  onImportWorkbook: (file: File) => void;
  onQuickSaveRoom: (title: string, override: RoomOverride) => Promise<boolean>;
  onToast: (msg: string, type?: 'info' | 'success' | 'warn' | 'error') => void;
}

const ENTITIES: SchemaEntity[] = [
  'Bilik',
  'Tempahan',
  'Penjaga Bilik',
  'Tetapan',
  'Log Audit',
];

export function DataRequirementsView({
  activeTab,
  rooms,
  picContacts,
  onUpdatePicContact,
  checklist,
  onToggleChecklist,
  onResetChecklist,
  onOpenRoomEdit,
  onImportRoomsCsv,
  onDownloadWorkbook,
  onImportWorkbook,
  onQuickSaveRoom,
  onToast,
}: DataRequirementsViewProps) {
  // Kamusan Data state
  const [entityFilter, setEntityFilter] = useState<'Semua' | SchemaEntity>('Semua');
  const [reqFilter, setReqFilter] = useState<'Semua' | RequirementLevel>('Semua');
  const [onlyGaps, setOnlyGaps] = useState(false);
  const [schemaSearch, setSchemaSearch] = useState('');
  const [copiedMode, setCopiedMode] = useState<string | null>(null);

  // Audit 55 bilik state
  const [auditBlock, setAuditBlock] = useState('');
  const [auditStatus, setAuditStatus] = useState<'all' | 'incomplete' | 'complete'>('all');
  const [auditSearch, setAuditSearch] = useState('');

  // Quick-fill Sheet Pengumpulan state
  const [sheetBlock, setSheetBlock] = useState('');
  const [sheetOnlyMissing, setSheetOnlyMissing] = useState(true);
  const [sheetSearch, setSheetSearch] = useState('');
  const [draftPax, setDraftPax] = useState<Record<string, string>>({});
  const [draftDesc, setDraftDesc] = useState<Record<string, string>>({});

  // Checklist filter
  const [checkCat, setCheckCat] = useState('Semua');

  // Overall live completeness stats
  const readinessStats = useMemo(() => {
    const withPax = rooms.filter((r) => extractCapacityPax(r.desc) !== null).length;
    const withFac = rooms.filter((r) => hasFacilityInfo(r.desc)).length;
    const picEmailDone = ALL_PICS.filter((p) => Boolean(picContacts[p]?.email?.trim())).length;
    const checkDone = checklist.filter((c) => c.done).length;
    const fullyCompleteRooms = rooms.filter(
      (r) => getRoomCompleteness(r, picContacts).missing.length === 0
    ).length;

    const totalPoints =
      rooms.length * 2 + ALL_PICS.length + checklist.length;
    const earnedPoints = withPax + withFac + picEmailDone + checkDone;
    const overallPct = Math.round((earnedPoints / totalPoints) * 100);

    return {
      withPax,
      withFac,
      picEmailDone,
      checkDone,
      fullyCompleteRooms,
      overallPct,
    };
  }, [rooms, picContacts, checklist]);

  const filteredSchema = useMemo(() => {
    const q = schemaSearch.trim().toLowerCase();
    return DATA_DICTIONARY.filter((d) => {
      if (entityFilter !== 'Semua' && d.entity !== entityFilter) return false;
      if (reqFilter !== 'Semua' && d.requirement !== reqFilter) return false;
      if (onlyGaps && !d.currentGap) return false;
      if (
        q &&
        ![d.entity, d.field, d.label, d.description, d.sharePointType, d.validation, d.currentGap || '']
          .join(' ')
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [entityFilter, reqFilter, onlyGaps, schemaSearch]);

  const auditedRooms = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return rooms
      .map((room) => ({
        room,
        audit: getRoomCompleteness(room, picContacts),
      }))
      .filter(({ room, audit }) => {
        if (auditBlock && room.mainBlock !== auditBlock) return false;
        if (auditStatus === 'incomplete' && audit.missing.length === 0) return false;
        if (auditStatus === 'complete' && audit.missing.length > 0) return false;
        if (
          q &&
          ![room.code, room.title, room.fullName, room.mainBlock, room.desc]
            .join(' ')
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      });
  }, [rooms, picContacts, auditBlock, auditStatus, auditSearch]);

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(label);
      onToast(`${label} berjaya disalin ke papan keratan.`, 'success');
      setTimeout(() => setCopiedMode(null), 1800);
    } catch {
      onToast('Tidak dapat menyalin secara automatik.', 'warn');
    }
  };

  const handleExportSchemaCsv = () => {
    const hdr = [
      'Entiti', 'NamaMedan', 'Label', 'JenisData', 'JenisSharePoint',
      'StatusKeperluan', 'Penerangan', 'Validasi', 'ContohNilai', 'JurangSemasa',
    ];
    const lines = [hdr.join(',')].concat(
      DATA_DICTIONARY.map((d) =>
        [
          d.entity, d.field, d.label, d.dataType, d.sharePointType,
          d.requirement, d.description, d.validation, d.example, d.currentGap || '',
        ]
          .map(escapeCsvCell)
          .join(',')
      )
    );
    downloadFile(
      'senarai_data_diperlukan_pasum_pps.csv',
      '\uFEFF' + lines.join('\r\n'),
      'text/csv;charset=utf-8;'
    );
    onToast('Senarai medan data (CSV) dimuat turun.', 'success');
  };

  const handleExportRoomTemplateCsv = () => {
    const hdr = [
      'code', 'title', 'mainBlock', 'fullName', 'pax',
      'desc', 'status', 'maintNote', 'pic_semasa', 'medan_belum_lengkap',
    ];
    const lines = [hdr.join(',')].concat(
      rooms.map((r) => {
        const pax = extractCapacityPax(r.desc);
        const audit = getRoomCompleteness(r, picContacts);
        return [
          r.code,
          r.title,
          r.mainBlock,
          r.fullName,
          pax ?? '',
          r.desc,
          r.status,
          r.maintNote,
          shortPicLabel(r.pic),
          audit.missing.join(' | '),
        ]
          .map(escapeCsvCell)
          .join(',');
      })
    );
    downloadFile(
      'templat_lengkapkan_data_55_bilik.csv',
      '\uFEFF' + lines.join('\r\n'),
      'text/csv;charset=utf-8;'
    );
    onToast('Templat 55 bilik dimuat turun. Boleh diisi dalam Excel & import semula.', 'success');
  };

  const handleExportChecklistCsv = () => {
    const hdr = ['ID', 'Kategori', 'Perkara', 'Pemilik', 'Keutamaan', 'Status', 'Catatan'];
    const lines = [hdr.join(',')].concat(
      checklist.map((c) =>
        [
          c.id,
          c.category,
          c.title,
          c.owner,
          c.priority,
          c.done ? 'Selesai' : 'Belum',
          c.description,
        ]
          .map(escapeCsvCell)
          .join(',')
      )
    );
    downloadFile(
      'senarai_semak_pelancaran_pasum_pps.csv',
      '\uFEFF' + lines.join('\r\n'),
      'text/csv;charset=utf-8;'
    );
    onToast('Senarai semak CSV dimuat turun.', 'success');
  };

  const handleCopyMarkdownChecklist = () => {
    const lines = [
      '# Senarai Data yang Diperlukan — Pasum@pps',
      '',
      `Kesediaan keseluruhan semasa: **${readinessStats.overallPct}%**`,
      `- Kapasiti (pax) bilik: ${readinessStats.withPax}/${rooms.length}`,
      `- Kemudahan bilik: ${readinessStats.withFac}/${rooms.length}`,
      `- E-mel rasmi PIC: ${readinessStats.picEmailDone}/${ALL_PICS.length}`,
      '',
      '## Senarai Semak Pelancaran',
      ...checklist.map(
        (c) => `- [${c.done ? 'x' : ' '}] **${c.title}** (${c.owner} · ${c.priority}) — ${c.description}`
      ),
    ];
    copyText(lines.join('\n'), 'Ringkasan Markdown');
  };

  const checklistCategories = useMemo(
    () => ['Semua', ...Array.from(new Set(checklist.map((c) => c.category)))],
    [checklist]
  );

  const quickSheetRooms = useMemo(() => {
    const q = sheetSearch.trim().toLowerCase();
    return rooms.filter((r) => {
      if (sheetBlock && r.mainBlock !== sheetBlock) return false;
      const missing =
        extractCapacityPax(r.desc) === null || !hasFacilityInfo(r.desc);
      if (sheetOnlyMissing && !missing) return false;
      if (
        q &&
        ![r.code, r.title, r.mainBlock, r.fullName, r.pic]
          .join(' ')
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rooms, sheetBlock, sheetOnlyMissing, sheetSearch]);

  const downloadCsvSheet = (
    filename: string,
    headers: string[],
    rows: (string | number)[][]
  ) => {
    const lines = [headers.map(escapeCsvCell).join(',')].concat(
      rows.map((r) => r.map(escapeCsvCell).join(','))
    );
    downloadFile(filename, '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8;');
    onToast(`${filename} berjaya dimuat turun.`, 'success');
  };

  const handleDownloadPicTemplateCsv = () => {
    downloadCsvSheet(
      'sheet_2_direktori_pic.csv',
      [
        'Nama Penuh PIC',
        'Bil Bilik',
        'Blok Seliaan',
        'E-mel Rasmi (@um.edu.my)',
        'No Telefon / Sambungan',
        'Pelulus Gantian (Backup PIC)',
        'Catatan',
      ],
      ALL_PICS.map((pic) => {
        const info = picContacts[pic] || { email: '', phone: '', backupPic: '', notes: '' };
        const assigned = rooms.filter((r) => r.pic === pic);
        const blocks = Array.from(new Set(assigned.map((r) => r.mainBlock))).join(', ');
        return [pic, assigned.length, blocks, info.email, info.phone, info.backupPic, info.notes];
      })
    );
  };

  const handleDownloadUnitTemplateCsv = () => {
    downloadCsvSheet(
      'sheet_3_unit_bahagian.csv',
      ['Kod Unit', 'Nama Rasmi Unit / Bahagian', 'Ketua Unit', 'E-mel Rasmi Unit', 'No Sambungan', 'Catatan'],
      [
        ['U01', 'Bahagian Akademik', '', '', '', 'Contoh — sila sahkan'],
        ['U02', 'Unit Sains Komputer', '', '', '', 'Contoh — sila sahkan'],
        ['U03', 'Unit Matematik', '', '', '', 'Contoh — sila sahkan'],
        ['U04', 'Unit IT & Media', '', '', '', 'Contoh — sila sahkan'],
        ['U05', 'Pengurusan Blok / Pentadbiran', '', '', '', 'Contoh — sila sahkan'],
      ]
    );
  };

  const handleDownloadHolidayTemplateCsv = () => {
    downloadCsvSheet(
      'sheet_4_kalendar_cuti.csv',
      ['Tarikh Mula (YYYY-MM-DD)', 'Tarikh Tamat (YYYY-MM-DD)', 'Jenis Sekatan', 'Nama Cuti / Acara', 'Skop Bilik', 'Catatan'],
      [
        ['2026-12-25', '2026-12-25', 'Cuti Umum', 'Hari Krismas (Contoh)', 'Semua 55 Bilik', 'Sahkan senarai cuti rasmi'],
        ['2027-01-01', '2027-01-01', 'Cuti Umum', 'Tahun Baru (Contoh)', 'Semua 55 Bilik', ''],
      ]
    );
  };

  const handleDownloadPolicyTemplateCsv = () => {
    downloadCsvSheet(
      'sheet_5_polisi_tetapan.csv',
      ['Kod', 'Perkara Polisi', 'Cadangan Lalai', 'Keputusan Rasmi', 'Disahkan Oleh', 'Tarikh', 'Catatan'],
      [
        ['P01', 'Mod pengesahan tempahan', 'Manual (PIC sahkan)', '', '', '', 'Manual vs Auto'],
        ['P02', 'Tempoh notis awal minimum', '2 hari bekerja', '', '', '', ''],
        ['P03', 'Had maksimum jam / sesi', '4 jam', '', '', '', ''],
        ['P04', 'Had tempahan ke hadapan', '14 minggu (1 semester)', '', '', '', ''],
        ['P05', 'Waktu operasi tempahan', '08:00 - 18:00', '', '', '', ''],
        ['P06', 'Akaun dibenarkan menempah', '@um.edu.my & @siswa.um.edu.my', '', '', '', ''],
      ]
    );
  };

  const handleDownloadBaselineTemplateCsv = () => {
    downloadCsvSheet(
      'sheet_6_jadual_baseline.csv',
      ['Tarikh Mula', 'Tarikh Akhir', 'Hari', 'Nama Bilik', 'Masa Mula', 'Masa Tamat', 'Tujuan / Kod Kursus', 'Nama Pensyarah', 'E-mel (@um.edu.my)', 'Unit', 'Catatan'],
      [
        ['2027-01-04', '2027-04-16', 'Isnin', 'KBT 1', '09:00', '11:00', 'Contoh: Kuliah Asas Komputer', 'Dr. Amir', 'amir@um.edu.my', 'Unit Sains Komputer', 'Padam baris contoh'],
      ]
    );
  };

  const toggleQuickFacility = (room: Room, token: string) => {
    const current = draftDesc[room.title] ?? room.desc;
    const escapeRx = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const cleanSep = (s: string) =>
      s
        .replace(/^[\s·,]+|[\s·,]+$/g, '')
        .replace(/(\s*·\s*){2,}/g, ' · ')
        .trim();

    const rx = new RegExp(`(^|[,·\\s]+)${escapeRx(token)}`, 'i');
    let next = current;
    if (rx.test(current)) {
      next = cleanSep(current.replace(rx, ''));
    } else {
      // Remove mutually exclusive token when toggling opposite state
      if (token === 'PROJECTOR') {
        next = cleanSep(next.replace(/(^|[,·\s]+)Tiada\s+Projektor/gi, ''));
      } else if (token === 'KOMPUTER') {
        next = cleanSep(next.replace(/(^|[,·\s]+)Tiada\s+Komputer/gi, ''));
      } else if (token === 'Tiada Projektor') {
        next = cleanSep(next.replace(/(^|[,·\s]+)PROJE[CK]TOR/gi, ''));
      } else if (token === 'Tiada Komputer') {
        next = cleanSep(next.replace(/(^|[,·\s]+)KOMPUTER/gi, ''));
      }
      next = next ? `${next} · ${token}` : token;
    }
    setDraftDesc((prev) => ({ ...prev, [room.title]: next }));
  };

  const saveQuickRoomRow = async (room: Room) => {
    const hasPaxDraft = draftPax[room.title] !== undefined;
    const paxStr = (
      draftPax[room.title] ??
      (extractCapacityPax(room.desc) !== null ? String(extractCapacityPax(room.desc)) : '')
    ).replace(/[^\d]/g, '');
    let finalDesc = (draftDesc[room.title] ?? room.desc).trim();
    if (paxStr) {
      if (/(\d+)\s*pax/i.test(finalDesc)) {
        finalDesc = finalDesc.replace(/(\d+)\s*pax/i, `${paxStr} pax`);
      } else {
        finalDesc = finalDesc ? `${paxStr} pax · ${finalDesc}` : `${paxStr} pax`;
      }
    } else if (hasPaxDraft) {
      finalDesc = finalDesc
        .replace(/(\d+)\s*pax/gi, '')
        .replace(/^[\s·,]+|[\s·,]+$/g, '')
        .replace(/(\s*·\s*){2,}/g, ' · ')
        .trim();
    }
    const ok = await onQuickSaveRoom(room.title, {
      desc: finalDesc,
      status: room.status,
      maintNote: room.maintNote,
      fullName: room.fullName,
      mainBlock: room.mainBlock,
      pic: room.pic,
    });
    if (!ok) return;
    setDraftPax((prev) => {
      const next = { ...prev };
      delete next[room.title];
      return next;
    });
    setDraftDesc((prev) => {
      const next = { ...prev };
      delete next[room.title];
      return next;
    });
  };

  return (
    <div className="space-y-4">
      {/* Live Data Readiness Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="card-3d card-3d-hover rounded-2xl px-4 py-3.5">
          <div className="text-xs font-medium text-slate-500">Kesediaan Keseluruhan</div>
          <div className="text-2xl font-bold text-[#0f2942] mt-1 font-mono tabular-nums">
            {readinessStats.overallPct}%
          </div>
          <div className="h-2 inset-3d rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${readinessStats.overallPct}%` }}
            />
          </div>
        </div>
        <div className="card-3d card-3d-hover rounded-2xl px-4 py-3.5">
          <div className="text-xs font-medium text-slate-500">Bilik Ada Kapasiti (pax)</div>
          <div className="text-2xl font-bold text-[#0f2942] mt-1 font-mono tabular-nums">
            {readinessStats.withPax}
            <span className="text-sm font-normal text-slate-400">/{rooms.length}</span>
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5 tabular-nums">
            {rooms.length - readinessStats.withPax} bilik perlu diisi
          </div>
        </div>
        <div className="card-3d card-3d-hover rounded-2xl px-4 py-3.5">
          <div className="text-xs font-medium text-slate-500">Bilik Ada Kemudahan</div>
          <div className="text-2xl font-bold text-[#0f2942] mt-1 font-mono tabular-nums">
            {readinessStats.withFac}
            <span className="text-sm font-normal text-slate-400">/{rooms.length}</span>
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5 tabular-nums">
            {rooms.length - readinessStats.withFac} bilik perlu disemak
          </div>
        </div>
        <div className="card-3d card-3d-hover rounded-2xl px-4 py-3.5">
          <div className="text-xs font-medium text-slate-500">E-mel Rasmi PIC</div>
          <div className="text-2xl font-bold text-[#0f2942] mt-1 font-mono tabular-nums">
            {readinessStats.picEmailDone}
            <span className="text-sm font-normal text-slate-400">/{ALL_PICS.length}</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Untuk notifikasi automatik
          </div>
        </div>
        <div className="card-3d card-3d-hover rounded-2xl px-4 py-3.5 col-span-2 lg:col-span-1">
          <div className="text-xs font-medium text-slate-500">Senarai Semak</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1 font-mono tabular-nums">
            {readinessStats.checkDone}
            <span className="text-sm font-normal text-slate-400">/{checklist.length}</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Perkara siap disahkan</div>
        </div>
      </div>

      {/* TAB 0: SHEET PENGUMPULAN DATA (EXCEL / GOOGLE SHEETS + BORANG PANTAS) */}
      {activeTab === 'sheet' && (
        <div className="space-y-4">
          {/* Primary Workbook Card */}
          <div className="card-3d rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700">
                  <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  <span>Excel (.xlsx) &amp; Serasi Google Sheets · 8 Helaian Lengkap</span>
                </div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#0f2942]">
                  Sheet Pengumpulan Data Pasum@pps
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
                  Fail Excel sedia isi lengkap dengan senarai dropdown automatik, formula status kelengkapan, penanda sel kuning untuk medan kosong, serta data semasa daripada pelayan. Muat naik terus ke Google Drive untuk diisi bersama dalam Google Sheets, kemudian import semula ke aplikasi.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-col gap-2 shrink-0 w-full lg:w-auto lg:min-w-[235px]">
                <button
                  type="button"
                  onClick={onDownloadWorkbook}
                  className="min-h-[48px] px-4 py-2.5 rounded-xl btn-3d-emerald text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Muat Turun Sheet (.xlsx)</span>
                </button>
                <label className="min-h-[46px] px-4 py-2 rounded-xl btn-3d-navy text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap">
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Import Sheet (.xlsx)</span>
                  <input
                    type="file"
                    accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onImportWorkbook(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>

            {/* 3-Step Flow */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100">
              <div className="card-3d-subtle rounded-xl p-3">
                <div className="font-mono text-[11px] font-bold text-blue-700">1. Muat Turun</div>
                <div className="text-xs text-slate-700 mt-1 leading-relaxed">
                  Tekan <strong>Muat Turun Sheet (.xlsx)</strong> untuk dapatkan fail terkini 8 helaian (termasuk 55 bilik &amp; 5 PIC).
                </div>
              </div>
              <div className="card-3d-subtle rounded-xl p-3">
                <div className="font-mono text-[11px] font-bold text-emerald-700">2. Isi &amp; Kongsi</div>
                <div className="text-xs text-slate-700 mt-1 leading-relaxed">
                  Buka dalam Excel atau muat naik ke <strong>Google Sheets</strong> dan kongsi kepada PIC. Isi sel berwarna <strong>kuning</strong>.
                </div>
              </div>
              <div className="card-3d-subtle rounded-xl p-3">
                <div className="font-mono text-[11px] font-bold text-amber-700">3. Import Semula</div>
                <div className="text-xs text-slate-700 mt-1 leading-relaxed">
                  Simpan/muat turun sebagai <strong>.xlsx</strong> dan tekan <strong>Import Sheet (.xlsx)</strong> — 55 bilik &amp; PIC dikemas kini serentak.
                </div>
              </div>
            </div>
          </div>

          {/* List of 8 Included Sheets + Individual CSV Exports */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                name: 'Panduan',
                owner: 'Semua',
                stat: `${readinessStats.overallPct}% siap`,
                desc: 'Arahan pengisian, ringkasan progress semasa & petunjuk warna.',
                onCsv: null as null | (() => void),
              },
              {
                name: '1_Senarai_55_Bilik',
                owner: 'PIC Blok & Admin',
                stat: `${readinessStats.withPax}/${rooms.length} pax`,
                desc: '55 bilik dengan dropdown kemudahan (Ya/Tidak), status & formula auto.',
                onCsv: handleExportRoomTemplateCsv,
              },
              {
                name: '2_Direktori_PIC',
                owner: 'Admin',
                stat: `${readinessStats.picEmailDone}/${ALL_PICS.length} e-mel`,
                desc: 'E-mel rasmi @um.edu.my, telefon/sambungan & pelulus gantian.',
                onCsv: handleDownloadPicTemplateCsv,
              },
              {
                name: '3_Unit_Bahagian',
                owner: 'Admin',
                stat: 'Templat CSV/XLSX',
                desc: 'Senarai rasmi Unit/Bahagian untuk penyeragaman laporan.',
                onCsv: handleDownloadUnitTemplateCsv,
              },
              {
                name: '4_Kalendar_Cuti',
                owner: 'Unit Akademik',
                stat: 'Templat CSV/XLSX',
                desc: 'Cuti umum, cuti semester, peperiksaan & tarikh sekat bilik.',
                onCsv: handleDownloadHolidayTemplateCsv,
              },
              {
                name: '5_Polisi_Tetapan',
                owner: 'Pengurusan PASUM',
                stat: '9 keputusan',
                desc: 'Mod kelulusan, notis awal, had jam & polisi akaun UM.',
                onCsv: handleDownloadPolicyTemplateCsv,
              },
              {
                name: '6_Jadual_Baseline',
                owner: 'Unit Akademik',
                stat: 'Templat kuliah',
                desc: 'Jadual kuliah tetap sedia ada sebelum tempahan dibuka.',
                onCsv: handleDownloadBaselineTemplateCsv,
              },
              {
                name: '7_Senarai_Semak',
                owner: 'Admin & IT',
                stat: `${readinessStats.checkDone}/${checklist.length} siap`,
                desc: 'Senarai semak pelancaran sistem & tarikh sasaran.',
                onCsv: handleExportChecklistCsv,
              },
            ].map((sh) => (
              <div
                key={sh.name}
                className="card-3d card-3d-hover rounded-2xl p-3.5 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-extrabold text-[#0f2942] break-all">
                      {sh.name}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{sh.owner}</div>
                  </div>
                  <span className="font-mono text-[10.5px] font-bold text-amber-800 whitespace-nowrap shrink-0">
                    {sh.stat}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed flex-1">{sh.desc}</p>
                {sh.onCsv ? (
                  <button
                    type="button"
                    onClick={sh.onCsv}
                    className="min-h-[40px] w-full px-3 py-1.5 rounded-xl btn-3d text-xs font-bold text-slate-700 inline-flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>CSV Helaian Ini</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onDownloadWorkbook}
                    className="min-h-[40px] w-full px-3 py-1.5 rounded-xl btn-3d text-xs font-semibold text-slate-700"
                  >
                    Dalam fail .xlsx
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Mobile-First In-App Quick Fill Sheet for 55 Rooms */}
          <div className="card-3d rounded-2xl p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#0f2942]">
                  Borang Pengisian Pantas Dalam Aplikasi (55 Bilik)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Isi terus daripada telefon tanpa perlu buka Excel — tekan <strong>Simpan</strong> pada setiap bilik.
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-amber-800 shrink-0">
                {quickSheetRooms.length} bilik dipaparkan
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={sheetSearch}
                  onChange={(e) => setSheetSearch(e.target.value)}
                  placeholder="Cari kod atau nama bilik..."
                  className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-base md:text-xs shadow-inner"
                />
              </div>
              <select
                value={sheetBlock}
                onChange={(e) => setSheetBlock(e.target.value)}
                className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-xs"
              >
                <option value="">Semua MainBlock</option>
                {BLOCK_ORDER.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
              <label className="min-h-[44px] md:min-h-0 px-3 rounded-xl md:rounded-lg card-3d-subtle inline-flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sheetOnlyMissing}
                  onChange={(e) => setSheetOnlyMissing(e.target.checked)}
                  className="w-5 h-5 md:w-4 md:h-4 accent-amber-600 shrink-0"
                />
                <span>Bilik belum lengkap sahaja</span>
              </label>
            </div>

            <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-0.5">
              {quickSheetRooms.length > 0 ? (
                quickSheetRooms.map((room) => {
                  const paxVal =
                    draftPax[room.title] ??
                    (extractCapacityPax(room.desc) !== null
                      ? String(extractCapacityPax(room.desc))
                      : '');
                  const descVal = draftDesc[room.title] ?? room.desc;
                  const dirty =
                    draftPax[room.title] !== undefined ||
                    draftDesc[room.title] !== undefined;

                  return (
                    <div
                      key={room.code}
                      className="card-3d-subtle rounded-2xl p-3 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono text-xs font-bold text-slate-600 mr-1.5">
                            {room.code}
                          </span>
                          <span className="text-sm font-bold text-[#0f2942]">
                            {room.title}
                          </span>
                          <span className="text-[11px] text-slate-500 ml-1.5">
                            · {room.mainBlock}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 truncate">
                          {shortPicLabel(room.pic)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr_auto] gap-2 items-center">
                        <input
                          type="number"
                          min={1}
                          max={2000}
                          inputMode="numeric"
                          value={paxVal}
                          onChange={(e) =>
                            setDraftPax((prev) => ({
                              ...prev,
                              [room.title]: e.target.value,
                            }))
                          }
                          placeholder="Pax (cth: 40)"
                          className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-3 text-base md:text-xs font-mono shadow-inner"
                        />
                        <input
                          type="text"
                          value={descVal}
                          onChange={(e) =>
                            setDraftDesc((prev) => ({
                              ...prev,
                              [room.title]: e.target.value,
                            }))
                          }
                          placeholder="Kemudahan (cth: PROJECTOR · WIFI / LAN)"
                          className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-3 text-base md:text-xs shadow-inner"
                        />
                        <button
                          type="button"
                          onClick={() => saveQuickRoomRow(room)}
                          className={`min-h-[44px] md:min-h-[36px] px-4 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 ${
                            dirty ? 'btn-3d-emerald' : 'btn-3d text-slate-700'
                          }`}
                        >
                          <Save className="w-3.5 h-3.5 shrink-0" />
                          <span>Simpan</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {FACILITY_OPTIONS.slice(0, 7).map((fac) => {
                          const active = descVal
                            .toLowerCase()
                            .includes(fac.toLowerCase());
                          return (
                            <button
                              key={fac}
                              type="button"
                              onClick={() => toggleQuickFacility(room, fac)}
                              className={`min-h-[36px] md:min-h-0 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                                active
                                  ? 'bg-emerald-700 border-emerald-700 text-white'
                                  : 'bg-white border-slate-300 text-slate-600'
                              }`}
                            >
                              {fac}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-8 text-center text-sm text-emerald-700 font-semibold">
                  Semua bilik dalam penapis ini sudah lengkap!
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: KAMUSAN & SKEMA DATA */}
      {activeTab === 'schema' && (
        <>
          <div className="card-3d rounded-2xl p-3 sm:p-4 space-y-3 no-print">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5">
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 md:flex-wrap">
                {(['Semua', ...ENTITIES] as const).map((ent) => {
                  const count =
                    ent === 'Semua'
                      ? DATA_DICTIONARY.length
                      : DATA_DICTIONARY.filter((d) => d.entity === ent).length;
                  return (
                    <button
                      key={ent}
                      type="button"
                      onClick={() => setEntityFilter(ent)}
                      className={`shrink-0 min-h-[40px] md:min-h-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                        entityFilter === ent
                          ? 'btn-3d-navy'
                          : 'btn-3d text-slate-700'
                      }`}
                    >
                      {ent} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() =>
                    copyText(JSON.stringify(DATA_DICTIONARY, null, 2), 'Skema JSON')
                  }
                  className="min-h-[40px] md:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl btn-3d text-xs font-semibold text-slate-700 whitespace-nowrap"
                >
                  {copiedMode === 'Skema JSON' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">JSON</span>
                </button>
                <button
                  type="button"
                  onClick={() => copyText(buildSqlSchema(), 'Skema SQL')}
                  className="min-h-[40px] md:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl btn-3d text-xs font-semibold text-slate-700 whitespace-nowrap"
                >
                  {copiedMode === 'Skema SQL' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate">SQL</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportSchemaCsv}
                  className="min-h-[40px] md:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl btn-3d-navy text-xs font-semibold whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">CSV</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 pt-2 border-t border-slate-100">
              <div className="sm:min-w-[160px]">
                <select
                  value={reqFilter}
                  onChange={(e) =>
                    setReqFilter(e.target.value as 'Semua' | RequirementLevel)
                  }
                  className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-xs font-medium"
                >
                  <option value="Semua">Semua Tahap Keperluan</option>
                  <option value="Wajib">Wajib</option>
                  <option value="Pilihan">Pilihan</option>
                  <option value="Auto">Auto (Dijana Sistem)</option>
                </select>
              </div>
              <label className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={onlyGaps}
                  onChange={(e) => setOnlyGaps(e.target.checked)}
                  className="w-5 h-5 md:w-4 md:h-4 accent-amber-600 shrink-0"
                />
                <span>Medan ada jurang data sahaja</span>
              </label>
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={schemaSearch}
                  onChange={(e) => setSchemaSearch(e.target.value)}
                  placeholder="Cari medan atau validasi..."
                  className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-base md:text-xs shadow-inner"
                />
              </div>
            </div>
          </div>

          {/* Mobile schema card list */}
          <div className="space-y-2.5 md:hidden">
            {filteredSchema.map((d) => (
              <div key={`${d.entity}-${d.field}`} className="card-3d rounded-2xl p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500">
                      <span>{d.entity}</span>
                      <span className="mx-1.5">·</span>
                      <span className="font-mono">{d.dataType}</span>
                    </div>
                    <div className="font-mono text-sm font-bold text-[#0f2942] break-all">
                      {d.field}
                    </div>
                    <div className="text-xs font-medium text-slate-700">{d.label}</div>
                  </div>
                  <span
                    className={`text-xs font-bold shrink-0 ${
                      d.requirement === 'Wajib'
                        ? 'text-rose-700'
                        : d.requirement === 'Auto'
                          ? 'text-blue-700'
                          : 'text-slate-600'
                    }`}
                  >
                    {d.requirement}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{d.description}</p>
                <div className="text-[11px] text-slate-500 space-y-0.5">
                  <div>SharePoint: {d.sharePointType}</div>
                  <div>Validasi: {d.validation}</div>
                  <div className="font-mono text-slate-600 break-words">Cth: {d.example}</div>
                </div>
                {d.currentGap && (
                  <div className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5">
                    Perlu tindakan: {d.currentGap}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="hidden md:block card-3d rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-3">Entiti</th>
                    <th className="py-2.5 px-3">Medan &amp; Label</th>
                    <th className="py-2.5 px-3">Jenis / SharePoint</th>
                    <th className="py-2.5 px-3">Keperluan</th>
                    <th className="py-2.5 px-3">Penerangan &amp; Validasi</th>
                    <th className="py-2.5 px-3">Contoh / Jurang Semasa</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSchema.map((d) => (
                    <tr
                      key={`${d.entity}-${d.field}`}
                      className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/60 align-top"
                    >
                      <td className="py-2.5 px-3 text-xs font-semibold text-slate-700 whitespace-nowrap">
                        {d.entity}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-[#0f2942]">
                          {d.field}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{d.label}</div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-mono text-[11px] text-slate-700">
                          {d.dataType}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {d.sharePointType}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            d.requirement === 'Wajib'
                              ? 'text-rose-700'
                              : d.requirement === 'Auto'
                                ? 'text-blue-700'
                                : 'text-slate-600'
                          }`}
                        >
                          {d.requirement}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-700 max-w-[300px]">
                        <div>{d.description}</div>
                        <div className="text-[11px] text-slate-500 mt-1">
                          Validasi: {d.validation}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs max-w-[260px]">
                        <div className="font-mono text-[11px] text-slate-600">
                          {d.example}
                        </div>
                        {d.currentGap && (
                          <div className="mt-1.5 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2 py-1">
                            Perlu tindakan: {d.currentGap}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 2: AUDIT KELENGKAPAN 55 BILIK */}
      {activeTab === 'audit' && (
        <>
          <div className="card-3d rounded-2xl p-3 sm:p-4 no-print">
            <div className="flex flex-col md:flex-row md:flex-wrap md:items-end justify-between gap-2.5 sm:gap-3">
              <div className="grid grid-cols-2 md:flex md:flex-wrap md:items-end gap-2 sm:gap-3 flex-1">
                <div className="md:min-w-[160px]">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    MainBlock
                  </label>
                  <select
                    value={auditBlock}
                    onChange={(e) => setAuditBlock(e.target.value)}
                    className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-sm"
                  >
                    <option value="">Semua Blok</option>
                    {BLOCK_ORDER.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:min-w-[155px]">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Status Data
                  </label>
                  <select
                    value={auditStatus}
                    onChange={(e) =>
                      setAuditStatus(e.target.value as 'all' | 'incomplete' | 'complete')
                    }
                    className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-sm"
                  >
                    <option value="all">Semua ({rooms.length})</option>
                    <option value="incomplete">Belum Lengkap</option>
                    <option value="complete">Lengkap (100%)</option>
                  </select>
                </div>
                <div className="col-span-2 md:flex-1 md:min-w-[190px]">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Carian Bilik
                  </label>
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={auditSearch}
                      onChange={(e) => setAuditSearch(e.target.value)}
                      placeholder="Kod, nama bilik..."
                      className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-base md:text-sm shadow-inner"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:flex md:flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportRoomTemplateCsv}
                  className="h-11 md:h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl btn-3d text-xs font-semibold text-slate-700 whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Templat CSV</span>
                </button>
                <label className="h-11 md:h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl btn-3d-navy text-xs font-semibold cursor-pointer whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Import CSV</span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onImportRoomsCsv(f);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Mobile audit card list */}
          <div className="space-y-2.5 md:hidden">
            {auditedRooms.map(({ room, audit }) => {
              const pax = extractCapacityPax(room.desc);
              return (
                <div key={room.code} className="card-3d rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-500">
                        <span className="font-mono font-semibold text-slate-700">{room.code}</span>
                        <span className="mx-1.5">·</span>
                        <span>{room.mainBlock}</span>
                      </div>
                      <div className="text-sm font-bold text-[#0f2942] truncate">{room.title}</div>
                      <div className="text-[11px] text-slate-500 truncate">{shortPicLabel(room.pic)}</div>
                    </div>
                    <span
                      className={`font-mono text-sm font-extrabold tabular-nums shrink-0 ${
                        audit.score === 100
                          ? 'text-emerald-700'
                          : audit.score >= 50
                            ? 'text-amber-700'
                            : 'text-rose-700'
                      }`}
                    >
                      {audit.score}%
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                    <div>
                      Kapasiti:{' '}
                      <strong className={pax !== null ? 'text-emerald-700' : 'text-rose-700'}>
                        {pax !== null ? `${pax} pax` : 'Tiada'}
                      </strong>
                    </div>
                    <div>
                      Kemudahan:{' '}
                      <strong className={audit.hasFacilities ? 'text-emerald-700' : 'text-rose-700'}>
                        {audit.hasFacilities ? 'Ada' : 'Tiada'}
                      </strong>
                    </div>
                    <div>
                      Nama Penuh:{' '}
                      <strong className={audit.hasFullName ? 'text-emerald-700' : 'text-rose-700'}>
                        {audit.hasFullName ? 'Ada' : 'Tiada'}
                      </strong>
                    </div>
                    <div>
                      E-mel PIC:{' '}
                      <strong className={audit.hasPicEmail ? 'text-emerald-700' : 'text-amber-700'}>
                        {audit.hasPicEmail ? 'Ada' : 'Belum'}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenRoomEdit(room.title)}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl btn-3d text-xs font-bold text-slate-800 no-print"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    {audit.missing.length > 0 ? 'Lengkapkan Data' : 'Edit Bilik'}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block card-3d rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-3">Kod</th>
                    <th className="py-2.5 px-3">Bilik &amp; Blok</th>
                    <th className="py-2.5 px-3 text-center">Kapasiti (pax)</th>
                    <th className="py-2.5 px-3 text-center">Kemudahan</th>
                    <th className="py-2.5 px-3 text-center">Nama Penuh</th>
                    <th className="py-2.5 px-3 text-center">E-mel PIC</th>
                    <th className="py-2.5 px-3 text-right">Skor</th>
                    <th className="py-2.5 px-3 no-print">Tindakan</th>
                  </tr>
                </thead>
                <tbody>
                  {auditedRooms.map(({ room, audit }) => {
                    const pax = extractCapacityPax(room.desc);
                    return (
                      <tr
                        key={room.code}
                        className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                      >
                        <td className="py-2.5 px-3 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                          {room.code}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{room.title}</div>
                          <div className="text-[11px] text-slate-500">
                            {room.mainBlock} · {shortPicLabel(room.pic)}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center text-xs font-mono tabular-nums">
                          {pax !== null ? (
                            <span className="text-emerald-700 font-semibold">{pax}</span>
                          ) : (
                            <span className="text-rose-700">Tiada</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center text-xs">
                          {audit.hasFacilities ? (
                            <span className="text-emerald-700 font-semibold">Ada</span>
                          ) : (
                            <span className="text-rose-700">Tiada</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center text-xs">
                          {audit.hasFullName ? (
                            <span className="text-emerald-700 font-semibold">Ada</span>
                          ) : (
                            <span className="text-rose-700">Tiada</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center text-xs">
                          {audit.hasPicEmail ? (
                            <span className="text-emerald-700 font-semibold">Ada</span>
                          ) : (
                            <span className="text-amber-700">Belum diisi</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold tabular-nums">
                          <span
                            className={
                              audit.score === 100
                                ? 'text-emerald-700'
                                : audit.score >= 50
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                            }
                          >
                            {audit.score}%
                          </span>
                        </td>
                        <td className="py-2.5 px-3 no-print whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onOpenRoomEdit(room.title)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg btn-3d text-xs font-semibold text-slate-700 hover:text-blue-700"
                          >
                            <Edit3 className="w-3 h-3" />
                            {audit.missing.length > 0 ? 'Lengkapkan' : 'Edit'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* TAB 3: MAKLUMAT PIC & ALIRAN PENGESAHAN */}
      {activeTab === 'pics' && (
        <div className="space-y-4">
          <div className="card-3d rounded-2xl p-5">
            <h3 className="text-sm font-bold text-[#0f2942] mb-2">
              Aliran Kerja Pengesahan Tempahan
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
              <div className="card-3d-subtle rounded-xl p-3">
                <div className="font-mono text-[11px] font-semibold text-blue-700">
                  Langkah 1
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">
                  Permohonan Staf
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  Staf pilih bilik, tarikh, slot masa (Daily/Weekly) &amp; isi maklumat pemohon.
                </div>
              </div>
              <div className="card-3d-subtle rounded-xl p-3 relative">
                <div className="font-mono text-[11px] font-semibold text-amber-700">
                  Langkah 2
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">
                  Semakan Konflik
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  Sistem halang pertindihan masa &amp; bilik berstatus Penyelenggaraan.
                </div>
                <ArrowRight className="hidden md:block w-4 h-4 text-slate-300 absolute -left-3.5 top-1/2 -translate-y-1/2 bg-white rounded-full" />
              </div>
              <div className="card-3d-subtle rounded-xl p-3 relative">
                <div className="font-mono text-[11px] font-semibold text-emerald-700">
                  Langkah 3
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">
                  Kelulusan PIC / Admin
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  PIC terima notifikasi e-mel &amp; buat keputusan Sahkan atau Tolak berserta sebab.
                </div>
                <ArrowRight className="hidden md:block w-4 h-4 text-slate-300 absolute -left-3.5 top-1/2 -translate-y-1/2 bg-white rounded-full" />
              </div>
              <div className="card-3d-subtle rounded-xl p-3 relative">
                <div className="font-mono text-[11px] font-semibold text-violet-700">
                  Langkah 4
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">
                  Rekod &amp; Log Audit
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  Status dikemas kini serta-merta &amp; setiap tindakan direkod dalam Log Audit.
                </div>
                <ArrowRight className="hidden md:block w-4 h-4 text-slate-300 absolute -left-3.5 top-1/2 -translate-y-1/2 bg-white rounded-full" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {ALL_PICS.map((picName) => {
              const info = picContacts[picName] || {
                email: '',
                phone: '',
                backupPic: '',
                notes: '',
              };
              const assigned = rooms.filter((r) => r.pic === picName);
              const blocks = Array.from(new Set(assigned.map((r) => r.mainBlock)));

              return (
                <div
                  key={picName}
                  className="card-3d card-3d-hover rounded-2xl p-4 space-y-3"
                >
                  <div>
                    <div className="text-[11px] text-slate-500">
                      <span className="font-mono font-semibold text-slate-700">
                        {assigned.length} bilik
                      </span>
                      <span className="mx-1.5">·</span>
                      <span>{blocks.join(', ')}</span>
                    </div>
                    <h4 className="text-sm font-bold text-[#0f2942] mt-0.5">
                      {shortPicLabel(picName)}
                    </h4>
                    <div className="text-[11px] text-slate-500 mt-0.5">{picName}</div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        E-mel Rasmi (@um.edu.my) *
                      </label>
                      <input
                        type="email"
                        value={info.email}
                        onChange={(e) =>
                          onUpdatePicContact(picName, { ...info, email: e.target.value })
                        }
                        placeholder="nama@um.edu.my"
                        className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-3 text-base md:text-xs shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        No. Telefon / Sambungan *
                      </label>
                      <input
                        type="text"
                        value={info.phone}
                        onChange={(e) =>
                          onUpdatePicContact(picName, { ...info, phone: e.target.value })
                        }
                        placeholder="cth: 03-7967 xxxx"
                        className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-3 text-base md:text-xs shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        Pelulus Gantian (Backup PIC)
                      </label>
                      <select
                        value={info.backupPic}
                        onChange={(e) =>
                          onUpdatePicContact(picName, {
                            ...info,
                            backupPic: e.target.value,
                          })
                        }
                        className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-3 text-base md:text-xs"
                      >
                        <option value="">Belum ditetapkan</option>
                        {ALL_PICS.filter((p) => p !== picName).map((p) => (
                          <option key={p} value={p}>
                            {shortPicLabel(p)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: SENARAI SEMAK PELANCARAN */}
      {activeTab === 'checklist' && (
        <div className="space-y-4">
          <div className="card-3d rounded-2xl p-3 sm:p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 no-print">
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 md:flex-wrap">
              {checklistCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCheckCat(cat)}
                  className={`shrink-0 min-h-[40px] md:min-h-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                    checkCat === cat
                      ? 'btn-3d-navy'
                      : 'btn-3d text-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleCopyMarkdownChecklist}
                className="min-h-[40px] md:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl btn-3d text-xs font-semibold text-slate-700 whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Markdown</span>
              </button>
              <button
                type="button"
                onClick={handleExportChecklistCsv}
                className="min-h-[40px] md:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl btn-3d-navy text-xs font-semibold whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">CSV</span>
              </button>
              <button
                type="button"
                onClick={onResetChecklist}
                className="min-h-[40px] md:min-h-0 px-2.5 sm:px-3 py-1.5 rounded-xl btn-3d text-xs font-semibold text-slate-600"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="card-3d rounded-2xl divide-y divide-slate-100 overflow-hidden">
            {checklist
              .filter((c) => checkCat === 'Semua' || c.category === checkCat)
              .map((item) => (
                <label
                  key={item.id}
                  className="flex items-start gap-3 p-3.5 sm:p-4 hover:bg-slate-50/70 transition-colors cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => onToggleChecklist(item.id)}
                    className="mt-0.5 w-5 h-5 md:w-4 md:h-4 accent-emerald-600 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span
                        className={`text-sm font-semibold ${
                          item.done
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span className="text-[11px] text-slate-500 whitespace-nowrap">
                        <span>{item.category}</span>
                        <span className="mx-1.5">·</span>
                        <span>{item.owner}</span>
                        <span className="mx-1.5">·</span>
                        <span
                          className={`font-semibold ${
                            item.priority === 'Tinggi'
                              ? 'text-rose-700'
                              : item.priority === 'Sederhana'
                                ? 'text-amber-700'
                                : 'text-slate-600'
                          }`}
                        >
                          {item.priority}
                        </span>
                      </span>
                    </div>
                    <p
                      className={`text-xs mt-1 leading-relaxed ${
                        item.done ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      {item.description}
                    </p>
                  </div>
                </label>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
