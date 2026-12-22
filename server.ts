import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { ALL_PICS, MASTER_ROOMS } from './src/data/masterData.ts';
import {
  buildDataCollectionWorkbook,
  parseDataCollectionWorkbook,
} from './server/dataCollectionWorkbook.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_UM_DOMAINS = new Set(['um.edu.my', 'siswa.um.edu.my']);
function isUmEmail(email: string): boolean {
  const lower = String(email || '').trim().toLowerCase();
  const at = lower.lastIndexOf('@');
  if (at === -1) return false;
  return ALLOWED_UM_DOMAINS.has(lower.slice(at + 1));
}

function readFirebaseProjectId(): string {
  try {
    const cfgPath = path.join(__dirname, 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      if (cfg && typeof cfg.projectId === 'string' && cfg.projectId.trim()) {
        return cfg.projectId.trim();
      }
    }
  } catch {
    // fallback to env var
  }
  return String(process.env.FIREBASE_PROJECT_ID || '').trim();
}

const FIREBASE_PROJECT_ID = readFirebaseProjectId();
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

interface VerifiedUmUser {
  uid: string;
  name: string;
  email: string;
  emailVerified: boolean;
}

interface AuthedRequest extends Request {
  umUser?: VerifiedUmUser;
}

let cachedCerts: Record<string, string> = {};
let certsExpireAt = 0;

async function getGoogleCerts(): Promise<Record<string, string>> {
  if (Date.now() < certsExpireAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(GOOGLE_CERTS_URL);
  if (!resp.ok) {
    throw new Error('Gagal mendapatkan sijil pengesahan Google.');
  }
  const data = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeSec = maxAgeMatch ? Math.max(60, parseInt(maxAgeMatch[1], 10)) : 3600;
  cachedCerts = data;
  certsExpireAt = Date.now() + maxAgeSec * 1000;
  return cachedCerts;
}

function decodeBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedUmUser> {
  if (!FIREBASE_PROJECT_ID) {
    throw new Error('Konfigurasi projek pengesahan belum tersedia.');
  }
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Format token tidak sah.');
  }
  const [headerB64, payloadB64, sigB64] = parts;
  let header: { alg?: string; kid?: string };
  try {
    header = JSON.parse(decodeBase64Url(headerB64).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
  } catch {
    throw new Error('Token log masuk tidak sah.');
  }
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Algoritma token tidak sah.');
  }

  const certs = await getGoogleCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    // Refresh certs once in case Google rotated keys
    certsExpireAt = 0;
    const freshCerts = await getGoogleCerts();
    if (!freshCerts[header.kid]) {
      throw new Error('Sijil token tidak dijumpai.');
    }
    return verifyWithCert(headerB64, payloadB64, sigB64, freshCerts[header.kid]);
  }
  return verifyWithCert(headerB64, payloadB64, sigB64, certPem);
}

function verifyWithCert(
  headerB64: string,
  payloadB64: string,
  sigB64: string,
  certPem: string
): VerifiedUmUser {
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const ok = verifier.verify(certPem, decodeBase64Url(sigB64));
  if (!ok) {
    throw new Error('Tandatangan token tidak sah.');
  }

  let payload: {
    aud?: string;
    iss?: string;
    exp?: number;
    iat?: number;
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  try {
    payload = JSON.parse(decodeBase64Url(payloadB64).toString('utf8'));
  } catch {
    throw new Error('Token log masuk tidak sah.');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT_ID) {
    throw new Error('Audien token tidak sah.');
  }
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) {
    throw new Error('Pengeluar token tidak sah.');
  }
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Sesi log masuk telah tamat. Sila log masuk semula.');
  }
  if (payload.iat && payload.iat > nowSec + 300) {
    throw new Error('Masa token tidak sah.');
  }
  if (!payload.sub || typeof payload.sub !== 'string') {
    throw new Error('ID pengguna tidak sah.');
  }

  const email = sanitizeStr(payload.email, 160).toLowerCase();
  if (!email || !payload.email_verified) {
    throw new Error('Alamat e-mel Google belum disahkan.');
  }
  if (!isUmEmail(email)) {
    throw new Error('Hanya akaun Google Universiti Malaya (@um.edu.my atau @siswa.um.edu.my) dibenarkan.');
  }

  const fallbackName = email.split('@')[0];
  const name = sanitizeStr(payload.name, 120) || fallbackName;

  return {
    uid: payload.sub,
    name,
    email,
    emailVerified: true,
  };
}

async function requireUmAuth(
  req: AuthedRequest,
  res: Response,
  next: express.NextFunction
): Promise<void> {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sila log masuk menggunakan akaun Google UM terlebih dahulu.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Token log masuk tidak ditemui.' });
    return;
  }
  try {
    req.umUser = await verifyFirebaseIdToken(token);
    next();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Pengesahan akaun gagal.';
    const isTransient =
      msg.includes('sijil pengesahan Google') ||
      msg.includes('Konfigurasi projek') ||
      /fetch failed|ECONNRESET|ETIMEDOUT|ENOTFOUND/i.test(msg);
    const status = isTransient ? 503 : msg.includes('Universiti Malaya') ? 403 : 401;
    res.status(status).json({ error: msg });
  }
}

type Recurrence = 'Once' | 'Daily' | 'Weekly';
type ApprovalStatus = 'Menunggu' | 'Disahkan' | 'Ditolak';
type RoomStatus = 'Aktif' | 'Penyelenggaraan';

interface RoomOverride {
  mainBlock?: string;
  fullName?: string;
  pic?: string;
  desc?: string;
  status?: RoomStatus;
  maintNote?: string;
}

interface Booking {
  ID: string;
  Date: string;
  Room: string;
  MainBlock: string;
  StartTime: string;
  EndTime: string;
  Hours: number;
  Purpose: string;
  PIC: string;
  Unit: string;
  Phone: string;
  Email: string;
  Notes: string;
  IsMine: 'Yes' | 'No';
  Recurrence: Recurrence;
  SeriesID: string;
  ApprovalStatus: ApprovalStatus;
  RejectReason: string;
  OwnerClientId?: string;
}

interface PicContact {
  email: string;
  phone: string;
  backupPic: string;
  notes: string;
}

interface Settings {
  requireApproval: boolean;
  staffName: string;
}

interface AuditLog {
  ts: string;
  role: string;
  actor: string;
  action: string;
  detail: string;
}

interface ChecklistItem {
  id: string;
  category: string;
  title: string;
  owner: string;
  priority: 'Tinggi' | 'Sederhana' | 'Rendah';
  description: string;
  done: boolean;
}

interface PersistedState {
  version: number;
  bookings: Booking[];
  roomOverrides: Record<string, RoomOverride>;
  settings: Settings;
  logs: AuditLog[];
  picContacts: Record<string, PicContact>;
  checklist: ChecklistItem[];
}

const DEFAULT_DATE = '2026-12-21';
const SOURCE_PATH = 'sites/AppsRoomBooking/Lists/Room';
const PIC_ZUBIR = 'MUHAMAD ZUBIR BIN ABD MANAF / 31';
const PIC_SYAMIEL = 'MUHAMMAD SYAMIEL BIN ZULKIFLE / 30';
const PIC_HAFIZI = 'MOHAMMAD HAFIZI BIN MOHD GHAZALI / 55';
const PIC_IT = 'SEEMANDASS A/L RYEPUN / 48 / MOHD HASRI BIN CHE ROS / 54';
const PIC_ILLZAM = 'MUHAMMAD ILLZAM BIN ISHAK / 64';

const BLOCK_ORDER = [
  'Kompleks Utama',
  'Pusat Asasi RPKJ',
  'Dewan',
  'Bilik Mesyuarat',
  'Makmal Komputer',
];

const MASTER_ROOM_INDEX: Record<string, { code: string; mainBlock: string }> = {
  'KBT 1': { code: 'R14', mainBlock: 'Kompleks Utama' },
  'KBT 2': { code: 'R15', mainBlock: 'Kompleks Utama' },
  'KBT 3': { code: 'R16', mainBlock: 'Kompleks Utama' },
  'KBT 4': { code: 'R17', mainBlock: 'Kompleks Utama' },
  'KBT 5': { code: 'R18', mainBlock: 'Kompleks Utama' },
  'KBT 6': { code: 'R19', mainBlock: 'Kompleks Utama' },
  'KBT 7': { code: 'R20', mainBlock: 'Kompleks Utama' },
  'KBT 8': { code: 'R21', mainBlock: 'Kompleks Utama' },
  'KBT 9': { code: 'R22', mainBlock: 'Kompleks Utama' },
  'KBT 10': { code: 'R23', mainBlock: 'Kompleks Utama' },
  'KBT 11': { code: 'R24', mainBlock: 'Kompleks Utama' },
  'KBT 12': { code: 'R25', mainBlock: 'Kompleks Utama' },
  'KBT 13': { code: 'R26', mainBlock: 'Kompleks Utama' },
  'KBT 14': { code: 'R27', mainBlock: 'Kompleks Utama' },
  'KBT 15': { code: 'R28', mainBlock: 'Kompleks Utama' },
  'BT L': { code: 'R51', mainBlock: 'Kompleks Utama' },
  'Smart Classroom': { code: 'R53', mainBlock: 'Kompleks Utama' },
  'BT 1': { code: 'R29', mainBlock: 'Pusat Asasi RPKJ' },
  'BT 2': { code: 'R30', mainBlock: 'Pusat Asasi RPKJ' },
  'BT 3': { code: 'R31', mainBlock: 'Pusat Asasi RPKJ' },
  'BT 4': { code: 'R32', mainBlock: 'Pusat Asasi RPKJ' },
  'BT 5': { code: 'R33', mainBlock: 'Pusat Asasi RPKJ' },
  'BT 6': { code: 'R34', mainBlock: 'Pusat Asasi RPKJ' },
  'BT 7': { code: 'R35', mainBlock: 'Pusat Asasi RPKJ' },
  'BT 8': { code: 'R36', mainBlock: 'Pusat Asasi RPKJ' },
  'BT 9': { code: 'R37', mainBlock: 'Pusat Asasi RPKJ' },
  'BT 13': { code: 'R38', mainBlock: 'Pusat Asasi RPKJ' },
  'BT 15': { code: 'R39', mainBlock: 'Pusat Asasi RPKJ' },
  'BS 4': { code: 'R40', mainBlock: 'Pusat Asasi RPKJ' },
  'BS 5': { code: 'R41', mainBlock: 'Pusat Asasi RPKJ' },
  'BS 6': { code: 'R42', mainBlock: 'Pusat Asasi RPKJ' },
  'LL 1': { code: 'R43', mainBlock: 'Pusat Asasi RPKJ' },
  'LL 2': { code: 'R44', mainBlock: 'Pusat Asasi RPKJ' },
  'ABT 7': { code: 'R45', mainBlock: 'Pusat Asasi RPKJ' },
  'ABT 8': { code: 'R46', mainBlock: 'Pusat Asasi RPKJ' },
  'ABT 9': { code: 'R47', mainBlock: 'Pusat Asasi RPKJ' },
  'ABT 10': { code: 'R48', mainBlock: 'Pusat Asasi RPKJ' },
  'ABT 11': { code: 'R49', mainBlock: 'Pusat Asasi RPKJ' },
  'ABT 12': { code: 'R54', mainBlock: 'Pusat Asasi RPKJ' },
  AVA: { code: 'R55', mainBlock: 'Pusat Asasi RPKJ' },
  DKU: { code: 'R06', mainBlock: 'Dewan' },
  Auditorium: { code: 'R09', mainBlock: 'Dewan' },
  Perpustakaan: { code: 'R10', mainBlock: 'Dewan' },
  'Dewan Seminar': { code: 'R11', mainBlock: 'Dewan' },
  'Dewan Kuliah A': { code: 'R12', mainBlock: 'Dewan' },
  'Dewan Kuliah B': { code: 'R13', mainBlock: 'Dewan' },
  COLA: { code: 'R52', mainBlock: 'Dewan' },
  'Bilik Mesyuarat 1': { code: 'R01', mainBlock: 'Bilik Mesyuarat' },
  'Bilik Mesyuarat 2': { code: 'R02', mainBlock: 'Bilik Mesyuarat' },
  'Bilik Mesyuarat 3': { code: 'R03', mainBlock: 'Bilik Mesyuarat' },
  'Bilik Mesyuarat 4': { code: 'R04', mainBlock: 'Bilik Mesyuarat' },
  'Bilik Mesyuarat AAJ': { code: 'R05', mainBlock: 'Bilik Mesyuarat' },
  'MK2-1': { code: 'R08', mainBlock: 'Makmal Komputer' },
  'MK2-2': { code: 'R07', mainBlock: 'Makmal Komputer' },
  'MK-L': { code: 'R50', mainBlock: 'Makmal Komputer' },
};

const DEMO_BOOKINGS: Booking[] = [
  { ID: 'B001', Date: '2026-12-21', Room: 'KBT 1', MainBlock: 'Kompleks Utama', StartTime: '09:00', EndTime: '11:00', Hours: 2, Purpose: 'Kuliah Asas Pengaturcaraan', PIC: 'Dr. Amir', Unit: 'Unit Sains Komputer', Phone: '03-7967 1012', Email: 'amir@um.edu.my', Notes: '', IsMine: 'No', Recurrence: 'Once', SeriesID: '', ApprovalStatus: 'Disahkan', RejectReason: '' },
  { ID: 'B002', Date: '2026-12-21', Room: 'BT 1', MainBlock: 'Pusat Asasi RPKJ', StartTime: '10:00', EndTime: '12:00', Hours: 2, Purpose: 'Kelas Tutorial Matematik', PIC: 'Pn. Farah', Unit: 'Unit Matematik', Phone: 'Samb. 244', Email: 'farah@um.edu.my', Notes: 'Perlukan marker papan putih tambahan.', IsMine: 'Yes', Recurrence: 'Once', SeriesID: '', ApprovalStatus: 'Menunggu', RejectReason: '' },
  { ID: 'B003', Date: '2026-12-21', Room: 'Dewan Seminar', MainBlock: 'Dewan', StartTime: '14:00', EndTime: '17:00', Hours: 3, Purpose: 'Taklimat Kemasukan Asasi', PIC: 'Unit Akademik', Unit: 'Bahagian Akademik', Phone: 'Samb. 108', Email: 'akademik.pasum@um.edu.my', Notes: 'Susunan kerusi teater + 2 mikrofon tanpa wayar.', IsMine: 'No', Recurrence: 'Once', SeriesID: '', ApprovalStatus: 'Disahkan', RejectReason: '' },
  { ID: 'B004', Date: '2026-12-21', Room: 'MK2-1', MainBlock: 'Makmal Komputer', StartTime: '08:00', EndTime: '10:00', Hours: 2, Purpose: 'Bengkel Python Demo', PIC: 'Saya (Demo)', Unit: 'Unit IT & Media', Phone: 'Samb. 311', Email: 'fail.pasum@um.edu.my', Notes: 'Perlu akses internet & Python 3.', IsMine: 'Yes', Recurrence: 'Once', SeriesID: '', ApprovalStatus: 'Menunggu', RejectReason: '' },
  { ID: 'B005', Date: '2026-12-22', Room: 'KBT 2', MainBlock: 'Kompleks Utama', StartTime: '11:00', EndTime: '13:00', Hours: 2, Purpose: 'Mesyuarat Penyelarasan', PIC: 'Ketua Blok', Unit: 'Pengurusan Blok', Phone: 'Samb. 119', Email: '', Notes: '', IsMine: 'No', Recurrence: 'Once', SeriesID: '', ApprovalStatus: 'Menunggu', RejectReason: '' },
];

const DEFAULT_SETTINGS: Settings = {
  requireApproval: true,
  staffName: 'Saya (Demo)',
};

const DEFAULT_CHECKLIST: ChecklistItem[] = [
  { id: 'c1', category: 'Data Induk Bilik', title: 'Lengkapkan kapasiti (pax) bagi kesemua 55 bilik', owner: 'PIC Blok', priority: 'Tinggi', description: '48 bilik (termasuk KBT 1–15, BT 1–15, ABT, MK) belum mempunyai angka kapasiti rasmi.', done: false },
  { id: 'c2', category: 'Data Induk Bilik', title: 'Senaraikan kemudahan setiap bilik (Projektor, PC, PA, Layar)', owner: 'PIC Blok & IT', priority: 'Tinggi', description: 'Sahkan peralatan berfungsi supaya pemohon tidak membuat tempahan bilik yang salah.', done: false },
  { id: 'c3', category: 'Data Induk Bilik', title: 'Sahkan nama paparan & alias Drive / SharePoint', owner: 'Admin', priority: 'Sederhana', description: 'Pastikan padanan kod R01–R55 tepat dan tiada bilik bertindih atau sudah dinyahaktif.', done: true },
  { id: 'c4', category: 'Data Induk Bilik', title: 'Tanda bilik yang sedang dalam penyelenggaraan semasa', owner: 'PIC Blok', priority: 'Tinggi', description: 'Isi status "Penyelenggaraan" dan nota tempoh jangkaan siap.', done: false },
  { id: 'c5', category: 'Maklumat PIC & Staf', title: 'Kumpul e-mel rasmi @um.edu.my bagi kesemua 5 kumpulan PIC', owner: 'Admin', priority: 'Tinggi', description: 'Diperlukan untuk notifikasi automatik tempahan menunggu & pengesahan.', done: false },
  { id: 'c6', category: 'Maklumat PIC & Staf', title: 'Tetapkan pelulus gantian (backup PIC) setiap blok', owner: 'Ketua Pentadbiran', priority: 'Sederhana', description: 'Elakkan permohonan tergendala semasa PIC utama bercuti.', done: false },
  { id: 'c7', category: 'Maklumat PIC & Staf', title: 'Sahkan senarai rasmi Unit / Bahagian pemohon', owner: 'Admin', priority: 'Sederhana', description: 'Tukarkan medan teks bebas Unit kepada dropdown seragam untuk laporan tepat.', done: false },
  { id: 'c8', category: 'Polisi & Operasi', title: 'Muktamadkan mod pengesahan (Manual vs Automatik)', owner: 'Pengurusan PASUM', priority: 'Tinggi', description: 'Tentukan bilik mana yang wajib pengesahan PIC (cth: Dewan, Makmal) berbanding auto-lulus.', done: false },
  { id: 'c9', category: 'Polisi & Operasi', title: 'Tetapkan had masa tempahan (awal & maksimum jam)', owner: 'Pengurusan PASUM', priority: 'Sederhana', description: 'cth: Tempahan mesti dibuat sekurang-kurangnya 2 hari bekerja lebih awal.', done: false },
  { id: 'c10', category: 'Kalendar & Cuti', title: 'Masukkan tarikh cuti umum & cuti semester 2026/2027', owner: 'Unit Akademik', priority: 'Tinggi', description: 'Supaya siri tempahan Weekly secara automatik melangkau tarikh cuti.', done: false },
  { id: 'c11', category: 'Kalendar & Cuti', title: 'Import jadual kuliah tetap sedia ada (baseline)', owner: 'Unit Akademik', priority: 'Tinggi', description: 'Muat naik jadual semester sebagai siri Weekly awal sebelum dibuka kepada staf.', done: false },
  { id: 'c12', category: 'Teknikal & Migrasi', title: 'Sahkan pelayan produksi & sandaran harian automatik', owner: 'Unit IT', priority: 'Tinggi', description: 'Gunakan sandaran JSON/CSV berkala dan pelayan kekal bagi storan fail berpusat.', done: false },
];

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'pasum_store.json');

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function nowStamp(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

function toMin(t: string): number {
  const p = String(t || '').split(':').map(Number);
  return p.length === 2 && !p.some(Number.isNaN) ? p[0] * 60 + p[1] : NaN;
}

function calcHours(s: string, e: string): number {
  const a = toMin(s);
  const b = toMin(e);
  return !Number.isNaN(a) && !Number.isNaN(b) && b > a
    ? Math.round(((b - a) / 60) * 100) / 100
    : 0;
}

function isOverlap(sA: string, eA: string, sB: string, eB: string): boolean {
  const a1 = toMin(sA);
  const a2 = toMin(eA);
  const b1 = toMin(sB);
  const b2 = toMin(eB);
  return ![a1, a2, b1, b2].some(Number.isNaN) && a1 < b2 && a2 > b1;
}

function nextId(prefix: string, list: string[], extra?: Set<string>): string {
  let max = 0;
  const rx = new RegExp(`^${prefix}(\\d+)$`, 'i');
  const scan = (v: string) => {
    const m = rx.exec(String(v || ''));
    if (m) max = Math.max(max, parseInt(m[1], 10));
  };
  list.forEach(scan);
  if (extra) extra.forEach(scan);
  return prefix + String(max + 1).padStart(3, '0');
}

function sanitizeStr(val: unknown, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function defaultState(): PersistedState {
  return {
    version: 1,
    bookings: DEMO_BOOKINGS.map((b) => ({ ...b })),
    roomOverrides: {},
    settings: { ...DEFAULT_SETTINGS },
    logs: [
      {
        ts: '2026-12-21 08:00',
        role: 'Admin',
        actor: 'Sistem',
        action: 'Mula Sistem',
        detail: '55 bilik & 5 tempahan demo dimuatkan (Pelayan Masa Nyata aktif).',
      },
    ],
    picContacts: {},
    checklist: DEFAULT_CHECKLIST.map((c) => ({ ...c })),
  };
}

function loadState(): PersistedState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) as Partial<PersistedState>;
      if (parsed && Array.isArray(parsed.bookings)) {
        return {
          version: Number(parsed.version) || 1,
          bookings: parsed.bookings,
          roomOverrides: parsed.roomOverrides && typeof parsed.roomOverrides === 'object' ? parsed.roomOverrides : {},
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
          logs: Array.isArray(parsed.logs) ? parsed.logs : [],
          picContacts: parsed.picContacts && typeof parsed.picContacts === 'object' ? parsed.picContacts : {},
          checklist: Array.isArray(parsed.checklist) && parsed.checklist.length > 0 ? parsed.checklist : DEFAULT_CHECKLIST,
        };
      }
    }
  } catch (err) {
    console.error('[store] Failed to load state, using defaults:', err);
  }
  const initial = defaultState();
  saveStateAtomic(initial);
  return initial;
}

function saveStateAtomic(next: PersistedState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmp = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2), 'utf8');
    fs.renameSync(tmp, DATA_FILE);
  } catch (err) {
    console.error('[store] Failed to persist state:', err);
  }
}

const state: PersistedState = loadState();

// Keep unused reference info intact for clarity
void SOURCE_PATH;
void PIC_ZUBIR;
void PIC_SYAMIEL;
void PIC_HAFIZI;
void PIC_IT;
void PIC_ILLZAM;

// Serialize all mutations via FIFO promise mutex so 100 concurrent requests NEVER double-book!
let mutexChain: Promise<void> = Promise.resolve();
function withLock<T>(fn: () => T | Promise<T>): Promise<T> {
  const run = mutexChain.then(fn, fn);
  mutexChain = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

// SSE client registry supporting 100+ simultaneous users
interface SseClient {
  id: string;
  res: Response;
  connectedAt: number;
}

const sseClients = new Map<string, SseClient>();
const MAX_SSE_CLIENTS = 500;

function sendSse(res: Response, event: string, data: unknown): void {
  try {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  } catch {
    // client disconnected; cleanup handled in close listener
  }
}

function broadcast(event: string, data: unknown): void {
  for (const [id, client] of sseClients.entries()) {
    try {
      client.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    } catch {
      sseClients.delete(id);
    }
  }
}

function broadcastPresence(): void {
  broadcast('presence', {
    onlineCount: sseClients.size,
    capacity: 100,
    version: state.version,
  });
}

function appendLog(role: string, actor: string, action: string, detail: string): AuditLog {
  const entry: AuditLog = {
    ts: nowStamp(),
    role: sanitizeStr(role, 40) || 'Staf',
    actor: sanitizeStr(actor, 120) || 'Pengguna',
    action: sanitizeStr(action, 80),
    detail: sanitizeStr(detail, 260),
  };
  state.logs.unshift(entry);
  if (state.logs.length > 200) state.logs.length = 200;
  return entry;
}

function bumpAndSave(): number {
  state.version += 1;
  saveStateAtomic(state);
  return state.version;
}

function findConflict(
  date: string,
  room: string,
  start: string,
  end: string,
  excludeId?: string | null
): Booking | null {
  return (
    state.bookings.find((b) => {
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

const app = express();
app.use(express.json({ limit: '6mb' }));

function broadcastSync(version: number): void {
  broadcast('sync', {
    version,
    onlineCount: sseClients.size,
    capacity: 100,
  });
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    ok: true,
    onlineCount: sseClients.size,
    version: state.version,
    bookings: state.bookings.length,
  });
});

// Real-time SSE invalidation stream (non-PII ticks only; data fetched via verified /api/state)
app.get('/api/events', (req: Request, res: Response) => {
  if (sseClients.size >= MAX_SSE_CLIENTS) {
    res.status(503).json({ error: 'Pelayan penuh sementara. Sila cuba sebentar lagi.' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  const clientId = crypto.randomUUID();
  sseClients.set(clientId, { id: clientId, res, connectedAt: Date.now() });

  // Broadcast non-PII presence and current state version immediately
  sendSse(res, 'sync', {
    version: state.version,
    onlineCount: sseClients.size,
    capacity: 100,
  });
  broadcastPresence();

  const keepAlive = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
      sseClients.delete(clientId);
    }
  }, 20000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(clientId);
    broadcastPresence();
  });
});

// Full authoritative state snapshot (requires verified UM Google account)
app.get('/api/state', requireUmAuth, (_req: AuthedRequest, res: Response) => {
  res.json({
    ...state,
    onlineCount: sseClients.size,
    capacity: 100,
  });
});

// Atomic booking creation (applicant name/email derived strictly from verified UM Google token)
app.post('/api/bookings', requireUmAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const umUser = req.umUser!;
    const body = req.body || {};
    const datesRaw = Array.isArray(body.dates) ? body.dates : [];
    const dates: string[] = datesRaw
      .map((d: unknown) => sanitizeStr(d, 10))
      .filter((d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d));
    const room = sanitizeStr(body.Room, 80);
    const startTime = sanitizeStr(body.StartTime, 5);
    const endTime = sanitizeStr(body.EndTime, 5);
    const purpose = sanitizeStr(body.Purpose, 200);
    const applicant = umUser.name;
    const email = umUser.email;
    const ownerClientId = umUser.uid;
    const role = sanitizeStr(body.role, 20) || 'staf';
    const skipConflicts = Boolean(body.skipConflicts);
    const requestedMode: Recurrence =
      body.Recurrence === 'Weekly'
        ? 'Weekly'
        : body.Recurrence === 'Daily'
          ? 'Daily'
          : 'Once';

    const meta = MASTER_ROOM_INDEX[room];
    const hours = calcHours(startTime, endTime);

    if (!meta || dates.length === 0 || dates.length > 200 || hours <= 0 || !purpose) {
      res.status(400).json({ error: 'Sila lengkapkan bilik, tarikh, masa dan tujuan tempahan.' });
      return;
    }

    const result = await withLock(() => {
      const ov = state.roomOverrides[room];
      if (ov?.status === 'Penyelenggaraan') {
        return {
          status: 409,
          error: `${room} sedang dalam penyelenggaraan${ov.maintNote ? ` (${ov.maintNote})` : ''}.`,
        };
      }

      const conflicts: { date: string; id: string; applicant: string; time: string }[] = [];
      const validDates: string[] = [];

      for (const d of dates) {
        const hit = findConflict(d, room, startTime, endTime, null);
        if (hit) {
          conflicts.push({
            date: d,
            id: hit.ID,
            applicant: hit.PIC,
            time: `${hit.StartTime}–${hit.EndTime}`,
          });
        } else {
          validDates.push(d);
        }
      }

      if (conflicts.length > 0 && !skipConflicts) {
        const first = conflicts[0];
        return {
          status: 409,
          error: `Slot telah ditempah oleh ${first.applicant} (${first.id}, ${first.date} ${first.time}).`,
          conflicts,
        };
      }

      if (validDates.length === 0) {
        return {
          status: 409,
          error: 'Semua tarikh yang dipilih telah bertindih dengan tempahan lain.',
          conflicts,
        };
      }

      const mode: Recurrence =
        requestedMode === 'Weekly' || validDates.length > 1 ? requestedMode : 'Once';
      const sid = mode === 'Once' ? '' : nextId('S', state.bookings.map((b) => b.SeriesID));
      const appSt: ApprovalStatus =
        role === 'staf' && state.settings.requireApproval ? 'Menunggu' : 'Disahkan';
      const mainBlock = (ov?.mainBlock && BLOCK_ORDER.includes(ov.mainBlock))
        ? ov.mainBlock
        : meta.mainBlock;

      const used = new Set<string>();
      const created: Booking[] = validDates.map((d) => {
        const id = nextId('B', state.bookings.map((b) => b.ID), used);
        used.add(id);
        return {
          ID: id,
          Date: d,
          Room: room,
          MainBlock: mainBlock,
          StartTime: startTime,
          EndTime: endTime,
          Hours: hours,
          Purpose: purpose,
          PIC: applicant,
          Unit: '',
          Phone: '',
          Email: email,
          Notes: '',
          IsMine: 'Yes',
          Recurrence: mode,
          SeriesID: sid,
          ApprovalStatus: appSt,
          RejectReason: '',
          OwnerClientId: ownerClientId,
        };
      });

      state.bookings.push(...created);
      const roleLabel = role === 'admin' ? 'Admin' : role === 'pic' ? 'Penjaga Bilik' : 'Staf';
      appendLog(
        roleLabel,
        `${applicant} (${email})`,
        'Tempahan Baharu',
        `${created.length} sesi ${room} (${appSt})`
      );
      const version = bumpAndSave();
      broadcastSync(version);

      return {
        status: 201,
        created,
        skippedCount: conflicts.length,
        version,
      };
    });

    if (result.status !== 201) {
      res.status(result.status).json(result);
      return;
    }
    res.status(201).json(result);
  } catch (err) {
    console.error('[POST /api/bookings]', err);
    res.status(500).json({ error: 'Ralat pelayan semasa menyimpan tempahan.' });
  }
});

// Atomic booking edit / approve / reject
app.patch('/api/bookings/:id', requireUmAuth, async (req: AuthedRequest, res: Response) => {
  const umUser = req.umUser!;
  const id = sanitizeStr(req.params.id, 30);
  const body = req.body || {};

  const result = await withLock(() => {
    const idx = state.bookings.findIndex((b) => b.ID === id);
    if (idx === -1) {
      return { status: 404, error: `Tempahan ${id} tidak ditemui.` };
    }
    const existing = state.bookings[idx];

    const nextDate = body.Date ? sanitizeStr(body.Date, 10) : existing.Date;
    const nextRoom = body.Room ? sanitizeStr(body.Room, 80) : existing.Room;
    const nextStart = body.StartTime ? sanitizeStr(body.StartTime, 5) : existing.StartTime;
    const nextEnd = body.EndTime ? sanitizeStr(body.EndTime, 5) : existing.EndTime;
    const nextStatus: ApprovalStatus =
      body.ApprovalStatus === 'Disahkan' ||
      body.ApprovalStatus === 'Menunggu' ||
      body.ApprovalStatus === 'Ditolak'
        ? body.ApprovalStatus
        : existing.ApprovalStatus;

    const meta = MASTER_ROOM_INDEX[nextRoom];
    if (!meta) {
      return { status: 400, error: 'Bilik tidak sah.' };
    }
    const hours = calcHours(nextStart, nextEnd);
    if (hours <= 0) {
      return { status: 400, error: 'Masa tamat mesti selepas masa mula.' };
    }

    if (nextStatus !== 'Ditolak') {
      const hit = findConflict(nextDate, nextRoom, nextStart, nextEnd, id);
      if (hit) {
        return {
          status: 409,
          error: `Slot bertindih dengan ${hit.PIC} (${hit.ID}, ${hit.StartTime}–${hit.EndTime}).`,
        };
      }
    }

    const ov = state.roomOverrides[nextRoom];
    const updated: Booking = {
      ...existing,
      Date: nextDate,
      Room: nextRoom,
      MainBlock: ov?.mainBlock || meta.mainBlock,
      StartTime: nextStart,
      EndTime: nextEnd,
      Hours: hours,
      Purpose: body.Purpose !== undefined ? sanitizeStr(body.Purpose, 200) : existing.Purpose,
      // Keep original applicant identity intact on edits (cannot spoof another UM user)
      PIC: existing.PIC,
      Email: existing.Email,
      OwnerClientId: existing.OwnerClientId,
      ApprovalStatus: nextStatus,
      RejectReason:
        body.RejectReason !== undefined
          ? sanitizeStr(body.RejectReason, 300)
          : existing.RejectReason,
    };

    state.bookings[idx] = updated;
    const roleLabel = sanitizeStr(body.actorRole, 30) || 'Staf';
    const actionLabel = sanitizeStr(body.actionLabel, 80) || 'Kemaskini Tempahan';
    const detailText =
      sanitizeStr(body.logDetail, 260) || `${updated.ID} (${updated.Room})`;
    appendLog(roleLabel, `${umUser.name} (${umUser.email})`, actionLabel, detailText);
    const version = bumpAndSave();
    broadcastSync(version);

    return { status: 200, booking: updated, version };
  });

  if (result.status !== 200) {
    res.status(result.status).json(result);
    return;
  }
  res.json(result);
});

// Delete single booking
app.delete('/api/bookings/:id', requireUmAuth, async (req: AuthedRequest, res: Response) => {
  const umUser = req.umUser!;
  const id = sanitizeStr(req.params.id, 30);
  const actorRole = sanitizeStr(req.query.role, 30) || 'Staf';

  const result = await withLock(() => {
    const exists = state.bookings.some((b) => b.ID === id);
    if (!exists) {
      return { status: 404, error: `Tempahan ${id} tidak ditemui.` };
    }
    state.bookings = state.bookings.filter((b) => b.ID !== id);
    appendLog(actorRole, `${umUser.name} (${umUser.email})`, 'Padam Tempahan', `ID ${id} dipadam.`);
    const version = bumpAndSave();
    broadcastSync(version);
    return { status: 200, id, version };
  });

  if (result.status !== 200) {
    res.status(result.status).json(result);
    return;
  }
  res.json(result);
});

// Delete whole series
app.delete('/api/series/:seriesId', requireUmAuth, async (req: AuthedRequest, res: Response) => {
  const umUser = req.umUser!;
  const seriesId = sanitizeStr(req.params.seriesId, 30);
  const actorRole = sanitizeStr(req.query.role, 30) || 'Staf';

  const result = await withLock(() => {
    const before = state.bookings.length;
    state.bookings = state.bookings.filter((b) => b.SeriesID !== seriesId);
    const removed = before - state.bookings.length;
    if (removed === 0) {
      return { status: 404, error: `Siri ${seriesId} tidak ditemui.` };
    }
    appendLog(
      actorRole,
      `${umUser.name} (${umUser.email})`,
      'Padam Siri',
      `Siri ${seriesId} (${removed} sesi) dipadam.`
    );
    const version = bumpAndSave();
    broadcastSync(version);
    return { status: 200, seriesId, removed, version };
  });

  if (result.status !== 200) {
    res.status(result.status).json(result);
    return;
  }
  res.json(result);
});

// Update room metadata / maintenance status
app.patch('/api/rooms/:title', requireUmAuth, async (req: AuthedRequest, res: Response) => {
  const umUser = req.umUser!;
  const title = sanitizeStr(decodeURIComponent(req.params.title), 80);
  const body = req.body || {};

  if (!MASTER_ROOM_INDEX[title]) {
    res.status(404).json({ error: 'Bilik tidak ditemui.' });
    return;
  }

  const result = await withLock(() => {
    const override: RoomOverride = {
      mainBlock:
        body.mainBlock && BLOCK_ORDER.includes(body.mainBlock)
          ? body.mainBlock
          : state.roomOverrides[title]?.mainBlock,
      fullName:
        body.fullName !== undefined
          ? sanitizeStr(body.fullName, 160)
          : state.roomOverrides[title]?.fullName,
      pic:
        body.pic !== undefined
          ? sanitizeStr(body.pic, 140)
          : state.roomOverrides[title]?.pic,
      desc:
        body.desc !== undefined
          ? sanitizeStr(body.desc, 300)
          : state.roomOverrides[title]?.desc,
      status: body.status === 'Penyelenggaraan' ? 'Penyelenggaraan' : 'Aktif',
      maintNote:
        body.maintNote !== undefined
          ? sanitizeStr(body.maintNote, 300)
          : state.roomOverrides[title]?.maintNote,
    };

    state.roomOverrides[title] = override;
    const roleLabel = sanitizeStr(body.actorRole, 30) || 'Admin';
    appendLog(
      roleLabel,
      `${umUser.name} (${umUser.email})`,
      'Kemaskini Bilik',
      `${title} (${override.status})`
    );
    const version = bumpAndSave();
    broadcastSync(version);
    return { status: 200, title, override, version };
  });

  res.json(result);
});

// Bulk update rooms (CSV import)
app.post('/api/rooms/bulk', requireUmAuth, async (req: AuthedRequest, res: Response) => {
  const umUser = req.umUser!;
  const updates = req.body?.updates;
  if (!updates || typeof updates !== 'object') {
    res.status(400).json({ error: 'Format kemaskini bilik tidak sah.' });
    return;
  }

  const result = await withLock(() => {
    let count = 0;
    for (const [title, ov] of Object.entries(updates as Record<string, RoomOverride>)) {
      if (!MASTER_ROOM_INDEX[title] || !ov || typeof ov !== 'object') continue;
      state.roomOverrides[title] = { ...state.roomOverrides[title], ...ov };
      count++;
    }
    appendLog(
      'Admin',
      `${umUser.name} (${umUser.email})`,
      'Import CSV Bilik',
      `${count} bilik dikemas kini daripada fail CSV.`
    );
    const version = bumpAndSave();
    broadcastSync(version);
    return { count, version };
  });

  res.json(result);
});

// Settings
app.put('/api/settings', requireUmAuth, async (req: AuthedRequest, res: Response) => {
  const umUser = req.umUser!;
  const body = req.body || {};
  const result = await withLock(() => {
    state.settings = {
      requireApproval:
        typeof body.requireApproval === 'boolean'
          ? body.requireApproval
          : state.settings.requireApproval,
      staffName: sanitizeStr(body.staffName, 100) || DEFAULT_SETTINGS.staffName,
    };
    appendLog(
      'Admin',
      `${umUser.name} (${umUser.email})`,
      'Simpan Tetapan',
      `Mod pengesahan: ${state.settings.requireApproval ? 'Manual' : 'Automatik'}`
    );
    const version = bumpAndSave();
    broadcastSync(version);
    return { settings: state.settings, version };
  });
  res.json(result);
});

// PIC contact directory
app.put('/api/pics', requireUmAuth, async (req: AuthedRequest, res: Response) => {
  const picName = sanitizeStr(req.body?.picName, 140);
  const contact = req.body?.contact;
  if (!picName || !contact || typeof contact !== 'object') {
    res.status(400).json({ error: 'Data PIC tidak sah.' });
    return;
  }
  const result = await withLock(() => {
    const clean: PicContact = {
      email: sanitizeStr(contact.email, 160),
      phone: sanitizeStr(contact.phone, 60),
      backupPic: sanitizeStr(contact.backupPic, 140),
      notes: sanitizeStr(contact.notes, 300),
    };
    state.picContacts[picName] = clean;
    const version = bumpAndSave();
    broadcastSync(version);
    return { picName, contact: clean, version };
  });
  res.json(result);
});

// Launch checklist
app.put('/api/checklist', requireUmAuth, async (req: AuthedRequest, res: Response) => {
  const items = req.body?.checklist;
  if (!Array.isArray(items)) {
    res.status(400).json({ error: 'Format senarai semak tidak sah.' });
    return;
  }
  const result = await withLock(() => {
    state.checklist = items;
    const version = bumpAndSave();
    broadcastSync(version);
    return { checklist: state.checklist, version };
  });
  res.json(result);
});

// Clear logs
app.delete('/api/logs', requireUmAuth, async (_req: AuthedRequest, res: Response) => {
  const result = await withLock(() => {
    state.logs = [];
    const version = bumpAndSave();
    broadcastSync(version);
    return { version };
  });
  res.json(result);
});

// Import full JSON backup
app.post('/api/import', requireUmAuth, async (req: AuthedRequest, res: Response) => {
  const umUser = req.umUser!;
  const body = req.body || {};
  if (!Array.isArray(body.bookings)) {
    res.status(400).json({ error: 'Fail JSON tidak sah (tiada senarai bookings).' });
    return;
  }

  const result = await withLock(() => {
    state.bookings = body.bookings.slice(0, 5000);
    if (body.roomOverrides && typeof body.roomOverrides === 'object') {
      state.roomOverrides = body.roomOverrides;
    }
    if (body.settings && typeof body.settings === 'object') {
      state.settings = {
        requireApproval:
          typeof body.settings.requireApproval === 'boolean'
            ? body.settings.requireApproval
            : DEFAULT_SETTINGS.requireApproval,
        staffName: sanitizeStr(body.settings.staffName, 100) || DEFAULT_SETTINGS.staffName,
      };
    }
    appendLog('Admin', `${umUser.name} (${umUser.email})`, 'Import JSON', `${state.bookings.length} tempahan diimport.`);
    const version = bumpAndSave();
    broadcastSync(version);
    return { version, count: state.bookings.length };
  });
  res.json(result);
});

// Reset demo data
app.post('/api/reset', requireUmAuth, async (req: AuthedRequest, res: Response) => {
  const umUser = req.umUser!;
  const result = await withLock(() => {
    const fresh = defaultState();
    state.bookings = fresh.bookings;
    state.roomOverrides = fresh.roomOverrides;
    state.settings = fresh.settings;
    state.logs = [
      {
        ts: nowStamp(),
        role: 'Admin',
        actor: `${umUser.name} (${umUser.email})`,
        action: 'Reset Demo',
        detail: `Data demo asal dipulihkan (${DEFAULT_DATE}).`,
      },
    ];
    state.picContacts = {};
    state.checklist = fresh.checklist;
    const version = bumpAndSave();
    broadcastSync(version);
    return { version };
  });
  res.json(result);
});

// Export multi-tab Excel (.xlsx) Data Collection Sheet (compatible with Excel & Google Sheets)
app.get(
  '/api/export/sheet-pengumpulan-data.xlsx',
  requireUmAuth,
  async (req: AuthedRequest, res: Response) => {
    try {
      const umUser = req.umUser!;
      const mergedRooms = MASTER_ROOMS.map((r) => {
        const ov = state.roomOverrides[r.title] || {};
        return {
          code: r.code,
          title: r.title,
          driveTitle: r.driveTitle,
          fullName: ov.fullName != null ? ov.fullName : r.fullName,
          mainBlock: ov.mainBlock || r.mainBlock,
          pic: ov.pic != null ? ov.pic : r.pic,
          desc: ov.desc != null ? ov.desc : r.desc,
          status: (ov.status === 'Penyelenggaraan' ? 'Penyelenggaraan' : 'Aktif') as
            | 'Aktif'
            | 'Penyelenggaraan',
          maintNote: ov.maintNote || '',
        };
      });

      const buffer = await buildDataCollectionWorkbook({
        rooms: mergedRooms,
        allPics: ALL_PICS,
        blockOrder: BLOCK_ORDER,
        picContacts: state.picContacts,
        checklist: state.checklist,
        requireApproval: state.settings.requireApproval,
        generatedBy: `${umUser.name} (${umUser.email})`,
        generatedAt: nowStamp(),
      });

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="Sheet_Pengumpulan_Data_Pasum_pps.xlsx"'
      );
      res.send(buffer);
    } catch (err) {
      console.error('[GET /api/export/sheet-pengumpulan-data.xlsx]', err);
      res.status(500).json({ error: 'Gagal menjana fail Excel pengumpulan data.' });
    }
  }
);

// Import filled Excel (.xlsx) Data Collection Sheet (updates 55 rooms + PIC directory atomically)
app.post(
  '/api/import/sheet-pengumpulan-data',
  requireUmAuth,
  async (req: AuthedRequest, res: Response) => {
    try {
      const umUser = req.umUser!;
      const fileBase64 = typeof req.body?.fileBase64 === 'string' ? req.body.fileBase64 : '';
      if (!fileBase64) {
        res.status(400).json({ error: 'Fail Excel (.xlsx) tidak ditemui.' });
        return;
      }
      const cleanB64 = fileBase64.includes(',') ? fileBase64.split(',').pop()! : fileBase64;
      const buffer = Buffer.from(cleanB64, 'base64');
      if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'Saiz fail Excel tidak sah (maksimum 5MB).' });
        return;
      }

      const parsed = await parseDataCollectionWorkbook(
        buffer,
        MASTER_ROOM_INDEX,
        BLOCK_ORDER,
        ALL_PICS
      );

      if (parsed.roomsUpdated === 0 && parsed.picsUpdated === 0) {
        res.status(400).json({
          error:
            'Tiada data bilik atau PIC baharu ditemui dalam fail Excel ini. Pastikan nama helaian asal dikekalkan.',
        });
        return;
      }

      const result = await withLock(() => {
        for (const [title, ov] of Object.entries(parsed.roomUpdates)) {
          state.roomOverrides[title] = {
            ...state.roomOverrides[title],
            ...ov,
          };
        }
        for (const [picName, contact] of Object.entries(parsed.picUpdates)) {
          state.picContacts[picName] = {
            email: contact.email,
            phone: contact.phone,
            backupPic: contact.backupPic,
            notes: contact.notes,
          };
        }
        appendLog(
          'Admin',
          `${umUser.name} (${umUser.email})`,
          'Import Sheet (.xlsx)',
          `${parsed.roomsUpdated} bilik & ${parsed.picsUpdated} PIC dikemas kini daripada Sheet Pengumpulan Data.`
        );
        const version = bumpAndSave();
        broadcastSync(version);
        return {
          roomsUpdated: parsed.roomsUpdated,
          picsUpdated: parsed.picsUpdated,
          version,
        };
      });

      res.json(result);
    } catch (err) {
      console.error('[POST /api/import/sheet-pengumpulan-data]', err);
      res.status(400).json({ error: 'Fail Excel (.xlsx) tidak sah atau rosak.' });
    }
  }
);

// Serve frontend (Vite dev middleware in dev, dist/ in production)
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Return JSON 404 for unknown API endpoints instead of SPA index.html
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Laluan API tidak ditemui.' });
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Pasum@pps] Server listening on http://localhost:${PORT} (SSE real-time active)`);
  });
}

startServer().catch((err) => {
  console.error('[Pasum@pps] Failed to start server:', err);
  process.exit(1);
});
