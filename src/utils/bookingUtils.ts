import {
  Booking,
  MainBlock,
  PicContact,
  Room,
  RoomOverride,
  RoomStatus,
} from '../types';
import {
  BLOCK_ORDER,
  DAY_NAMES,
  DAY_SHORT,
  DEFAULT_DATE,
  MASTER_ROOMS,
  MONTH_SHORT,
  PIC_HAFIZI,
  PIC_ILLZAM,
  PIC_IT,
  PIC_SYAMIEL,
  PIC_ZUBIR,
} from '../data/masterData';

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function parseYMD(ymd: string): Date | null {
  const p = String(ymd || '')
    .split('-')
    .map(Number);
  if (p.length !== 3 || p.some(Number.isNaN)) return null;
  return new Date(p[0], p[1] - 1, p[2], 12, 0, 0);
}

export function formatYMD(dt: Date): string {
  return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
}

export function addDaysYMD(ymd: string, d: number): string {
  const dt = parseYMD(ymd);
  if (!dt) return ymd;
  dt.setDate(dt.getDate() + d);
  return formatYMD(dt);
}

export function getMonday(ymd: string): string {
  const dt = parseYMD(ymd) || parseYMD(DEFAULT_DATE)!;
  const dow = dt.getDay();
  dt.setDate(dt.getDate() + (dow === 0 ? -6 : 1 - dow));
  return formatYMD(dt);
}

export function getWeekDates(ymd: string): string[] {
  const m = getMonday(ymd);
  return Array.from({ length: 7 }, (_, i) => addDaysYMD(m, i));
}

export function getDow(ymd: string): number {
  const dt = parseYMD(ymd);
  return dt ? dt.getDay() : 1;
}

export function formatDateMY(ymd: string): string {
  const dt = parseYMD(ymd);
  return dt
    ? `${DAY_NAMES[dt.getDay()]}, ${dt.getDate()} ${MONTH_SHORT[dt.getMonth()]} ${dt.getFullYear()}`
    : ymd;
}

export function formatDateShort(ymd: string): string {
  const dt = parseYMD(ymd);
  return dt
    ? `${DAY_SHORT[dt.getDay()]}, ${dt.getDate()} ${MONTH_SHORT[dt.getMonth()]}`
    : ymd;
}

export function toMin(t: string): number {
  const p = String(t || '')
    .split(':')
    .map(Number);
  return p.length === 2 && !p.some(Number.isNaN) ? p[0] * 60 + p[1] : NaN;
}

export function calcHours(s: string, e: string): number {
  const a = toMin(s);
  const b = toMin(e);
  return !Number.isNaN(a) && !Number.isNaN(b) && b > a
    ? Math.round(((b - a) / 60) * 100) / 100
    : 0;
}

export function fmtHours(h: number): string {
  const n = Number(h) || 0;
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');
}

export function isOverlap(
  sA: string,
  eA: string,
  sB: string,
  eB: string
): boolean {
  const a1 = toMin(sA);
  const a2 = toMin(eA);
  const b1 = toMin(sB);
  const b2 = toMin(eB);
  return ![a1, a2, b1, b2].some(Number.isNaN) && a1 < b2 && a2 > b1;
}

export function shortPicLabel(picStr: string): string {
  if (picStr === PIC_ZUBIR) return 'En. Zubir / 31';
  if (picStr === PIC_SYAMIEL) return 'En. Syamiel / 30';
  if (picStr === PIC_HAFIZI) return 'En. Hafizi / 55';
  if (picStr === PIC_IT) return 'Seemandass & Hasri / 48,54';
  if (picStr === PIC_ILLZAM) return 'En. Illzam / 64';
  return String(picStr || '').split(' ').slice(0, 2).join(' ');
}

export function escapeCsvCell(val: unknown): string {
  let s = String(val == null ? '' : val);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[",\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
  return s;
}

export function downloadFile(name: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 200);
}

export interface ParsedFacility {
  text: string;
  tone: 'blue' | 'green' | 'amber' | 'slate';
}

export function extractCapacityPax(desc: string): number | null {
  if (!desc) return null;
  const m = desc.match(/(\d+)\s*pax/i);
  return m ? parseInt(m[1], 10) : null;
}

export function hasFacilityInfo(desc: string): boolean {
  if (!desc) return false;
  return /PROJECTOR|PROJEKTOR|KOMPUTER|LAYAR PUTIH|PA SYSTEM|MIKROFON|PAPAN PUTIH|WIFI|LAN|PENGHAWA DINGIN|Tiada Projektor|Tiada Komputer/i.test(
    desc
  );
}

export function parseFacilityTags(desc: string): ParsedFacility[] {
  if (!desc) return [];
  const out: ParsedFacility[] = [];
  const pax = desc.match(/(\d+)\s*pax/i);
  if (pax) out.push({ text: `${pax[1]} pax`, tone: 'blue' });
  if (/PROJE[CK]TOR/i.test(desc) && !/Tiada Projektor/i.test(desc)) {
    out.push({ text: 'Projektor', tone: 'green' });
  }
  if (/Tiada Projektor/i.test(desc)) {
    out.push({ text: 'Tiada Projektor', tone: 'amber' });
  }
  if (/KOMPUTER/i.test(desc) && !/Tiada Komputer/i.test(desc)) {
    out.push({ text: 'Komputer', tone: 'green' });
  }
  if (/Tiada Komputer/i.test(desc)) {
    out.push({ text: 'Tiada Komputer', tone: 'amber' });
  }
  if (/LAYAR PUTIH/i.test(desc)) {
    out.push({ text: 'Layar Putih', tone: 'slate' });
  }
  if (/PA SYSTEM|MIKROFON/i.test(desc)) {
    out.push({ text: 'PA / Mikrofon', tone: 'green' });
  }
  if (/PAPAN PUTIH/i.test(desc)) {
    out.push({ text: 'Papan Putih', tone: 'slate' });
  }
  if (/WIFI|LAN/i.test(desc)) {
    out.push({ text: 'WiFi / LAN', tone: 'blue' });
  }
  if (/PENGHAWA DINGIN/i.test(desc)) {
    out.push({ text: 'Penghawa Dingin', tone: 'blue' });
  }
  return out;
}

export function getRoom(
  title: string,
  overrides: Record<string, RoomOverride>
): Room | null {
  const base = MASTER_ROOMS.find((r) => r.title === title);
  if (!base) return null;
  const ov = overrides[title] || {};
  return {
    ...base,
    mainBlock: (ov.mainBlock as MainBlock) || base.mainBlock,
    fullName: ov.fullName != null ? ov.fullName : base.fullName,
    pic: ov.pic != null ? ov.pic : base.pic,
    desc: ov.desc != null ? ov.desc : base.desc,
    status: ov.status === 'Penyelenggaraan' ? 'Penyelenggaraan' : 'Aktif',
    maintNote: ov.maintNote || '',
  };
}

export function getAllRooms(overrides: Record<string, RoomOverride>): Room[] {
  return MASTER_ROOMS.map((r) => getRoom(r.title, overrides)!);
}

export function getRoomCompleteness(
  room: Room,
  picContacts: Record<string, PicContact>
): {
  hasPax: boolean;
  hasFacilities: boolean;
  hasFullName: boolean;
  hasPicEmail: boolean;
  missing: string[];
  score: number;
} {
  const hasPax = extractCapacityPax(room.desc) !== null;
  const hasFacilities = hasFacilityInfo(room.desc);
  const hasFullName = room.fullName.trim().length > 0;
  const picInfo = picContacts[room.pic];
  const hasPicEmail = Boolean(picInfo?.email?.trim());

  const missing: string[] = [];
  if (!hasPax) missing.push('Kapasiti (pax)');
  if (!hasFacilities) missing.push('Kemudahan');
  if (!hasFullName) missing.push('Nama Penuh');
  if (!hasPicEmail) missing.push('E-mel PIC');

  const done = 4 - missing.length;
  return {
    hasPax,
    hasFacilities,
    hasFullName,
    hasPicEmail,
    missing,
    score: Math.round((done / 4) * 100),
  };
}

export function normalizeBooking(b: Partial<Booking>): Booking {
  const base = MASTER_ROOMS.find((r) => r.title === b.Room);
  const rec =
    b.Recurrence === 'Daily' || b.Recurrence === 'Weekly'
      ? b.Recurrence
      : 'Once';
  const appSt =
    b.ApprovalStatus === 'Menunggu' ||
    b.ApprovalStatus === 'Disahkan' ||
    b.ApprovalStatus === 'Ditolak'
      ? b.ApprovalStatus
      : 'Disahkan';
  const start = String(b.StartTime || '08:00').slice(0, 5);
  const end = String(b.EndTime || '10:00').slice(0, 5);
  return {
    ID: String(b.ID || ''),
    Date: String(b.Date || DEFAULT_DATE),
    Room: String(b.Room || ''),
    MainBlock: base ? base.mainBlock : String(b.MainBlock || ''),
    StartTime: start,
    EndTime: end,
    Hours: calcHours(start, end) || Number(b.Hours) || 0,
    Purpose: String(b.Purpose || ''),
    PIC: String(b.PIC || ''),
    Unit: String(b.Unit || ''),
    Phone: String(b.Phone || ''),
    Email: String(b.Email || ''),
    Notes: String(b.Notes || ''),
    IsMine:
      b.IsMine === 'Yes' || (b.IsMine as unknown) === true ? 'Yes' : 'No',
    Recurrence: rec,
    SeriesID: rec === 'Once' ? '' : String(b.SeriesID || ''),
    ApprovalStatus: appSt,
    RejectReason: String(b.RejectReason || ''),
    OwnerClientId: b.OwnerClientId ? String(b.OwnerClientId) : undefined,
  };
}

export function nextId(
  prefix: string,
  list: string[],
  extraUsed?: Set<string>
): string {
  let max = 0;
  const rx = new RegExp('^' + prefix + '(\\d+)$', 'i');
  const scan = (v: string) => {
    const m = rx.exec(String(v || ''));
    if (m) max = Math.max(max, parseInt(m[1], 10));
  };
  list.forEach(scan);
  if (extraUsed) extraUsed.forEach(scan);
  return prefix + String(max + 1).padStart(3, '0');
}

export function findConflict(
  bookings: Booking[],
  date: string,
  room: string,
  start: string,
  end: string,
  excludeId?: string | null
): Booking | null {
  return (
    bookings.find((b) => {
      if (excludeId && b.ID === excludeId) return false;
      if (b.ApprovalStatus === 'Ditolak') return false;
      return (
        b.Date === date &&
        b.Room === room &&
        isOverlap(start, end, b.StartTime, b.EndTime)
      );
    }) || null
  );
}

// Parse simple RFC-4180 CSV line
function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

export function parseRoomCsvUpdate(
  csvText: string
): { updates: Record<string, RoomOverride>; updatedCount: number } {
  const clean = csvText.replace(/^\uFEFF/, '').trim();
  const lines = clean.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return { updates: {}, updatedCount: 0 };

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase().trim());
  const idx = (names: string[]) =>
    headers.findIndex((h) => names.includes(h));

  const titleIdx = idx(['title', 'namapendek', 'bilik']);
  const codeIdx = idx(['code', 'kodbilik', 'kod']);
  const blockIdx = idx(['mainblock', 'blok']);
  const fullNameIdx = idx(['fullname', 'namapenuh']);
  const descIdx = idx(['desc', 'kemudahan', 'kapasitidankemudahan']);
  const paxIdx = idx(['pax', 'kapasiti', 'kapasitipax']);
  const statusIdx = idx(['status']);
  const maintIdx = idx(['maintnote', 'notapenyelenggaraan']);

  const updates: Record<string, RoomOverride> = {};
  let updatedCount = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const rawTitle = titleIdx >= 0 ? cols[titleIdx] : '';
    const rawCode = codeIdx >= 0 ? cols[codeIdx] : '';
    const master = MASTER_ROOMS.find(
      (r) =>
        (rawTitle && r.title.toLowerCase() === rawTitle.toLowerCase()) ||
        (rawCode && r.code.toLowerCase() === rawCode.toLowerCase())
    );
    if (!master) continue;

    const ov: RoomOverride = {};
    if (blockIdx >= 0 && BLOCK_ORDER.includes(cols[blockIdx] as MainBlock)) {
      ov.mainBlock = cols[blockIdx] as MainBlock;
    }
    if (fullNameIdx >= 0 && cols[fullNameIdx]) {
      ov.fullName = cols[fullNameIdx];
    }
    const rawPax = paxIdx >= 0 ? cols[paxIdx] : '';
    const rawDesc = descIdx >= 0 ? cols[descIdx] : '';
    if (rawPax || rawDesc) {
      const hasPaxInDesc = /(\d+)\s*pax/i.test(rawDesc);
      const paxNum = rawPax.replace(/[^\d]/g, '');
      if (paxNum && !hasPaxInDesc) {
        ov.desc = rawDesc ? `${paxNum} pax · ${rawDesc}` : `${paxNum} pax`;
      } else {
        ov.desc = rawDesc;
      }
    }
    if (statusIdx >= 0) {
      const st = cols[statusIdx];
      if (st === 'Aktif' || st === 'Penyelenggaraan') {
        ov.status = st as RoomStatus;
      }
    }
    if (maintIdx >= 0 && cols[maintIdx] !== undefined) {
      ov.maintNote = cols[maintIdx];
    }

    if (Object.keys(ov).length > 0) {
      updates[master.title] = ov;
      updatedCount++;
    }
  }

  return { updates, updatedCount };
}

export function buildSqlSchema(): string {
  return `-- Skema Pangkalan Data: Sistem Tempahan Bilik Pasum@pps
CREATE TABLE rooms (
  code          VARCHAR(10) PRIMARY KEY,
  title         VARCHAR(80) UNIQUE NOT NULL,
  drive_title   VARCHAR(120),
  full_name     VARCHAR(160) NOT NULL,
  main_block    VARCHAR(40) NOT NULL CHECK (main_block IN ('Kompleks Utama','Pusat Asasi RPKJ','Dewan','Bilik Mesyuarat','Makmal Komputer')),
  pic_name      VARCHAR(120) NOT NULL,
  capacity_pax  INT,
  facilities    TEXT,
  status        VARCHAR(20) NOT NULL DEFAULT 'Aktif' CHECK (status IN ('Aktif','Penyelenggaraan')),
  maint_note    TEXT,
  source_path   VARCHAR(200)
);

CREATE TABLE pic_directory (
  pic_name      VARCHAR(120) PRIMARY KEY,
  email         VARCHAR(160) NOT NULL,
  phone         VARCHAR(60) NOT NULL,
  backup_pic    VARCHAR(120),
  notes         TEXT
);

CREATE TABLE bookings (
  id              VARCHAR(16) PRIMARY KEY,
  booking_date    DATE NOT NULL,
  room_title      VARCHAR(80) NOT NULL REFERENCES rooms(title),
  main_block      VARCHAR(40) NOT NULL,
  start_time      TIME NOT NULL,
  end_time        TIME NOT NULL,
  hours           NUMERIC(4,2) NOT NULL,
  purpose         VARCHAR(255) NOT NULL,
  applicant_name  VARCHAR(120) NOT NULL,
  unit            VARCHAR(120),
  phone           VARCHAR(60),
  email           VARCHAR(160),
  notes           TEXT,
  recurrence      VARCHAR(12) NOT NULL DEFAULT 'Once' CHECK (recurrence IN ('Once','Daily','Weekly')),
  series_id       VARCHAR(16),
  approval_status VARCHAR(20) NOT NULL DEFAULT 'Menunggu' CHECK (approval_status IN ('Menunggu','Disahkan','Ditolak')),
  reject_reason   TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id         BIGSERIAL PRIMARY KEY,
  logged_at  TIMESTAMPTZ DEFAULT NOW(),
  role       VARCHAR(30) NOT NULL,
  actor      VARCHAR(120) NOT NULL,
  action     VARCHAR(80) NOT NULL,
  detail     TEXT
);`;
}
