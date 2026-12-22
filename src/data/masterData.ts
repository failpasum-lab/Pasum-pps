import {
  Booking,
  ChecklistItem,
  DataFieldSpec,
  MainBlock,
  MasterRoom,
  Settings,
} from '../types';

export const BLOCK_ORDER: MainBlock[] = [
  'Kompleks Utama',
  'Pusat Asasi RPKJ',
  'Dewan',
  'Bilik Mesyuarat',
  'Makmal Komputer',
];

export const BLOCK_COLORS: Record<MainBlock, string> = {
  'Kompleks Utama': '#1d4ed8',
  'Pusat Asasi RPKJ': '#059669',
  Dewan: '#6d28d9',
  'Bilik Mesyuarat': '#d97706',
  'Makmal Komputer': '#0e7490',
};

export const SOURCE_PATH = 'sites/AppsRoomBooking/Lists/Room';
export const DEFAULT_DATE = '2026-12-21';
export const MAX_WEEKLY_SESSIONS = 200;

export const PIC_ZUBIR = 'MUHAMAD ZUBIR BIN ABD MANAF / 31';
export const PIC_SYAMIEL = 'MUHAMMAD SYAMIEL BIN ZULKIFLE / 30';
export const PIC_HAFIZI = 'MOHAMMAD HAFIZI BIN MOHD GHAZALI / 55';
export const PIC_IT = 'SEEMANDASS A/L RYEPUN / 48 / MOHD HASRI BIN CHE ROS / 54';
export const PIC_ILLZAM = 'MUHAMMAD ILLZAM BIN ISHAK / 64';
export const ALL_PICS = [PIC_ZUBIR, PIC_SYAMIEL, PIC_HAFIZI, PIC_IT, PIC_ILLZAM];

export const MASTER_ROOMS: MasterRoom[] = [
  // Kompleks Utama (17)
  { id: 1, code: 'R14', title: 'KBT 1', driveTitle: 'KBT 1', fullName: 'Kuliah Bersarung / Bilik Kuliah 1', driveFullName: 'KOMPLEK BILIK TUTORIAL 1', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 2, code: 'R15', title: 'KBT 2', driveTitle: 'KBT 2', fullName: 'Bilik Kuliah 2', driveFullName: 'KOMPLEK BILIK TUTORIAL 2', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 3, code: 'R16', title: 'KBT 3', driveTitle: 'KBT 3', fullName: 'Bilik Kuliah 3', driveFullName: 'KOMPLEK BILIK TUTORIAL 3', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 4, code: 'R17', title: 'KBT 4', driveTitle: 'KBT 4', fullName: 'Bilik Kuliah 4', driveFullName: 'KOMPLEK BILIK TUTORIAL 4', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 5, code: 'R18', title: 'KBT 5', driveTitle: 'KBT 5', fullName: 'Bilik Kuliah 5', driveFullName: 'KOMPLEK BILIK TUTORIAL 5', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 6, code: 'R19', title: 'KBT 6', driveTitle: 'KBT 6', fullName: 'Bilik Kuliah 6', driveFullName: 'KOMPLEK BILIK TUTORIAL 6', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 7, code: 'R20', title: 'KBT 7', driveTitle: 'KBT 7', fullName: 'Bilik Kuliah 7', driveFullName: 'KOMPLEK BILIK TUTORIAL 7', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 8, code: 'R21', title: 'KBT 8', driveTitle: 'KBT 8', fullName: 'Bilik Kuliah 8', driveFullName: 'KOMPLEK BILIK TUTORIAL 8', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 9, code: 'R22', title: 'KBT 9', driveTitle: 'KBT 9', fullName: 'Bilik Kuliah 9', driveFullName: 'KOMPLEK BILIK TUTORIAL 9', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 10, code: 'R23', title: 'KBT 10', driveTitle: 'KBT 10', fullName: 'Bilik Kuliah 10', driveFullName: 'KOMPLEK BILIK TUTORIAL 10', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 11, code: 'R24', title: 'KBT 11', driveTitle: 'KBT 11', fullName: 'Bilik Kuliah 11', driveFullName: 'KOMPLEK BILIK TUTORIAL 11', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 12, code: 'R25', title: 'KBT 12', driveTitle: 'KBT 12', fullName: 'Bilik Kuliah 12', driveFullName: 'KOMPLEK BILIK TUTORIAL 12', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 13, code: 'R26', title: 'KBT 13', driveTitle: 'KBT 13', fullName: 'Bilik Kuliah 13', driveFullName: 'KOMPLEK BILIK TUTORIAL 13', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 14, code: 'R27', title: 'KBT 14', driveTitle: 'KBT 14', fullName: 'Bilik Kuliah 14', driveFullName: 'KOMPLEK BILIK TUTORIAL 14', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 15, code: 'R28', title: 'KBT 15', driveTitle: 'KBT 15', fullName: 'Bilik Kuliah 15', driveFullName: 'KOMPLEK BILIK TUTORIAL 15', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 16, code: 'R51', title: 'BT L', driveTitle: 'BT L', fullName: 'Bilik Kuliah L (Kompleks Utama)', driveFullName: 'BILIK TUTORIAL LIBRARY', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 17, code: 'R53', title: 'Smart Classroom', driveTitle: 'Smart Classroom', fullName: 'Smart Classroom Pasum@pps', driveFullName: 'Smart Classroom', mainBlock: 'Kompleks Utama', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  // Pusat Asasi RPKJ (23)
  { id: 18, code: 'R29', title: 'BT 1', driveTitle: 'BT 1', fullName: 'Bilik Tutorial 1', driveFullName: 'BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 19, code: 'R30', title: 'BT 2', driveTitle: 'BT 2', fullName: 'Bilik Tutorial 2', driveFullName: 'BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 20, code: 'R31', title: 'BT 3', driveTitle: 'BT 3', fullName: 'Bilik Tutorial 3', driveFullName: 'BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 21, code: 'R32', title: 'BT 4', driveTitle: 'BT 4', fullName: 'Bilik Tutorial 4', driveFullName: 'BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 22, code: 'R33', title: 'BT 5', driveTitle: 'BT 5', fullName: 'Bilik Tutorial 5', driveFullName: 'BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 23, code: 'R34', title: 'BT 6', driveTitle: 'BT 6', fullName: 'Bilik Tutorial 6', driveFullName: 'BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 24, code: 'R35', title: 'BT 7', driveTitle: 'BT 7', fullName: 'Bilik Tutorial 7', driveFullName: 'BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 25, code: 'R36', title: 'BT 8', driveTitle: 'BT 8', fullName: 'Bilik Tutorial 8', driveFullName: 'BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 26, code: 'R37', title: 'BT 9', driveTitle: 'BT 9', fullName: 'Bilik Tutorial 9', driveFullName: 'BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 27, code: 'R38', title: 'BT 13', driveTitle: 'BT 13', fullName: 'Bilik Tutorial 13', driveFullName: 'BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 28, code: 'R39', title: 'BT 15', driveTitle: 'BT 15', fullName: 'Bilik Tutorial 15', driveFullName: 'BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 29, code: 'R40', title: 'BS 4', driveTitle: 'BS 4', fullName: 'Bilik Seminar 4', driveFullName: 'BILIK SEMINAR', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_HAFIZI, desc: '', path: SOURCE_PATH },
  { id: 30, code: 'R41', title: 'BS 5', driveTitle: 'BS 5', fullName: 'Bilik Seminar 5', driveFullName: 'BILIK SEMINAR', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_HAFIZI, desc: '', path: SOURCE_PATH },
  { id: 31, code: 'R42', title: 'BS 6', driveTitle: 'BS 6', fullName: 'Bilik Seminar 6', driveFullName: 'BILIK SEMINAR', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_HAFIZI, desc: '', path: SOURCE_PATH },
  { id: 32, code: 'R43', title: 'LL 1', driveTitle: 'LL 1', fullName: 'Language Lab 1', driveFullName: 'LANGUAGE LAB', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 33, code: 'R44', title: 'LL 2', driveTitle: 'LL 2', fullName: 'Language Lab 2', driveFullName: 'LANGUAGE LAB', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 34, code: 'R45', title: 'ABT 7', driveTitle: 'ABT 7', fullName: 'Anjung Bilik Tutorial 7', driveFullName: 'AMBANG BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 35, code: 'R46', title: 'ABT 8', driveTitle: 'ABT 8', fullName: 'Anjung Bilik Tutorial 8', driveFullName: 'AMBANG BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 36, code: 'R47', title: 'ABT 9', driveTitle: 'ABT 9', fullName: 'Anjung Bilik Tutorial 9', driveFullName: 'AMBANG BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 37, code: 'R48', title: 'ABT 10', driveTitle: 'ABT 10', fullName: 'Anjung Bilik Tutorial 10', driveFullName: 'AMBANG BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 38, code: 'R49', title: 'ABT 11', driveTitle: 'ABT 11', fullName: 'Anjung Bilik Tutorial 11', driveFullName: 'AMBANG BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 39, code: 'R54', title: 'ABT 12', driveTitle: 'ABT 12', fullName: 'Anjung Bilik Tutorial 12', driveFullName: 'AMBANG BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  { id: 40, code: 'R55', title: 'AVA', driveTitle: 'AVA', fullName: 'Audio Visual Room (AVA)', driveFullName: 'BILIK TUTORIAL', mainBlock: 'Pusat Asasi RPKJ', pic: PIC_SYAMIEL, desc: '', path: SOURCE_PATH },
  // Dewan (7)
  { id: 41, code: 'R06', title: 'DKU', driveTitle: 'Dewan Kuliah Utama', fullName: 'Dewan Kuliah Utama', driveFullName: 'Dewan DKU', mainBlock: 'Dewan', pic: PIC_SYAMIEL, desc: '600 pax', path: SOURCE_PATH },
  { id: 42, code: 'R09', title: 'Auditorium', driveTitle: 'Auditorium', fullName: 'Auditorium Pasum@pps', driveFullName: 'Dewan Auditorium', mainBlock: 'Dewan', pic: PIC_ZUBIR, desc: '500 pax', path: SOURCE_PATH },
  { id: 43, code: 'R10', title: 'Perpustakaan', driveTitle: 'Perpustakaan', fullName: 'Ruang Perpustakaan / Bacaan', driveFullName: 'Dewan Perpustakaan', mainBlock: 'Dewan', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 44, code: 'R11', title: 'Dewan Seminar', driveTitle: 'Dewan Seminar', fullName: 'Dewan Seminar', driveFullName: 'Bilik Seminar', mainBlock: 'Dewan', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  { id: 45, code: 'R12', title: 'Dewan Kuliah A', driveTitle: 'Dewan Kuliah A', fullName: 'Dewan Kuliah A', driveFullName: 'Asasi Lama DK A', mainBlock: 'Dewan', pic: PIC_HAFIZI, desc: '', path: SOURCE_PATH },
  { id: 46, code: 'R13', title: 'Dewan Kuliah B', driveTitle: 'Dewan Kuliah B', fullName: 'Dewan Kuliah B', driveFullName: 'Asasi Lama DK B', mainBlock: 'Dewan', pic: PIC_HAFIZI, desc: '', path: SOURCE_PATH },
  { id: 47, code: 'R52', title: 'COLA', driveTitle: 'COLA', fullName: 'COLA Hall', driveFullName: 'COLA', mainBlock: 'Dewan', pic: PIC_ZUBIR, desc: '', path: SOURCE_PATH },
  // Bilik Mesyuarat (5)
  { id: 48, code: 'R01', title: 'Bilik Mesyuarat 1', driveTitle: 'Bilik Mesyuarat 1', fullName: 'Bilik Mesyuarat 1', driveFullName: 'MESYUARAT 1', mainBlock: 'Bilik Mesyuarat', pic: PIC_ILLZAM, desc: '55pax , · Item , PROJECTOR , KOMPUTER , LAYAR PUTIH', path: SOURCE_PATH },
  { id: 49, code: 'R02', title: 'Bilik Mesyuarat 2', driveTitle: 'Bilik Mesyuarat 2', fullName: 'Bilik Mesyuarat 2', driveFullName: 'MESYUARAT 2', mainBlock: 'Bilik Mesyuarat', pic: PIC_ZUBIR, desc: '16 pax', path: SOURCE_PATH },
  { id: 50, code: 'R03', title: 'Bilik Mesyuarat 3', driveTitle: 'Bilik Mesyuarat 3', fullName: 'Bilik Mesyuarat 3', driveFullName: 'MESYUARAT 3', mainBlock: 'Bilik Mesyuarat', pic: PIC_ZUBIR, desc: '13 pax · Tiada Projektor', path: SOURCE_PATH },
  { id: 51, code: 'R04', title: 'Bilik Mesyuarat 4', driveTitle: 'Bilik Mesyuarat 4', fullName: 'Bilik Mesyuarat 4', driveFullName: 'MESYUARAT 4', mainBlock: 'Bilik Mesyuarat', pic: PIC_ZUBIR, desc: '12 pax · Tiada Projektor · Tiada Komputer', path: SOURCE_PATH },
  { id: 52, code: 'R05', title: 'Bilik Mesyuarat AAJ', driveTitle: 'Bilik Mesyuarat AAJ', fullName: 'Bilik Mesyuarat AAJ', driveFullName: 'MESYUARAT AAJ', mainBlock: 'Bilik Mesyuarat', pic: PIC_SYAMIEL, desc: '20 pax · Tiada Komputer', path: SOURCE_PATH },
  // Makmal Komputer (3)
  { id: 53, code: 'R08', title: 'MK2-1', driveTitle: 'MK2-1', fullName: 'Makmal Komputer 2-1', driveFullName: 'Kompleks Makmal Komputer', mainBlock: 'Makmal Komputer', pic: PIC_IT, desc: '', path: SOURCE_PATH },
  { id: 54, code: 'R07', title: 'MK2-2', driveTitle: 'MK2-2', fullName: 'Makmal Komputer 2-2', driveFullName: 'Kompleks Makmal Komputer', mainBlock: 'Makmal Komputer', pic: PIC_IT, desc: '', path: SOURCE_PATH },
  { id: 55, code: 'R50', title: 'MK-L', driveTitle: 'MK-L', fullName: 'Makmal Komputer L', driveFullName: 'MAKMAL KOMPUTER LIBRARY', mainBlock: 'Makmal Komputer', pic: PIC_IT, desc: '', path: SOURCE_PATH },
];

export const DEMO_BOOKINGS: Booking[] = [
  { ID: 'B001', Date: '2026-12-21', Room: 'KBT 1', MainBlock: 'Kompleks Utama', StartTime: '09:00', EndTime: '11:00', Hours: 2, Purpose: 'Kuliah Asas Pengaturcaraan', PIC: 'Dr. Amir', Unit: 'Unit Sains Komputer', Phone: '03-7967 1012', Email: 'amir@um.edu.my', Notes: '', IsMine: 'No', Recurrence: 'Once', SeriesID: '', ApprovalStatus: 'Disahkan', RejectReason: '' },
  { ID: 'B002', Date: '2026-12-21', Room: 'BT 1', MainBlock: 'Pusat Asasi RPKJ', StartTime: '10:00', EndTime: '12:00', Hours: 2, Purpose: 'Kelas Tutorial Matematik', PIC: 'Pn. Farah', Unit: 'Unit Matematik', Phone: 'Samb. 244', Email: 'farah@um.edu.my', Notes: 'Perlukan marker papan putih tambahan.', IsMine: 'Yes', Recurrence: 'Once', SeriesID: '', ApprovalStatus: 'Menunggu', RejectReason: '' },
  { ID: 'B003', Date: '2026-12-21', Room: 'Dewan Seminar', MainBlock: 'Dewan', StartTime: '14:00', EndTime: '17:00', Hours: 3, Purpose: 'Taklimat Kemasukan Asasi', PIC: 'Unit Akademik', Unit: 'Bahagian Akademik', Phone: 'Samb. 108', Email: 'akademik.pasum@um.edu.my', Notes: 'Susunan kerusi teater + 2 mikrofon tanpa wayar.', IsMine: 'No', Recurrence: 'Once', SeriesID: '', ApprovalStatus: 'Disahkan', RejectReason: '' },
  { ID: 'B004', Date: '2026-12-21', Room: 'MK2-1', MainBlock: 'Makmal Komputer', StartTime: '08:00', EndTime: '10:00', Hours: 2, Purpose: 'Bengkel Python Demo', PIC: 'Saya (Demo)', Unit: 'Unit IT & Media', Phone: 'Samb. 311', Email: 'fail.pasum@um.edu.my', Notes: 'Perlu akses internet & Python 3.', IsMine: 'Yes', Recurrence: 'Once', SeriesID: '', ApprovalStatus: 'Menunggu', RejectReason: '' },
  { ID: 'B005', Date: '2026-12-22', Room: 'KBT 2', MainBlock: 'Kompleks Utama', StartTime: '11:00', EndTime: '13:00', Hours: 2, Purpose: 'Mesyuarat Penyelarasan', PIC: 'Ketua Blok', Unit: 'Pengurusan Blok', Phone: 'Samb. 119', Email: '', Notes: '', IsMine: 'No', Recurrence: 'Once', SeriesID: '', ApprovalStatus: 'Menunggu', RejectReason: '' },
];

export const DEFAULT_SETTINGS: Settings = {
  requireApproval: true,
  staffName: 'Saya (Demo)',
};

export const SLOTS_1H = [
  { label: '08–09', start: '08:00', end: '09:00' },
  { label: '09–10', start: '09:00', end: '10:00' },
  { label: '10–11', start: '10:00', end: '11:00' },
  { label: '11–12', start: '11:00', end: '12:00' },
  { label: '12–13', start: '12:00', end: '13:00' },
  { label: '13–14', start: '13:00', end: '14:00' },
  { label: '14–15', start: '14:00', end: '15:00' },
  { label: '15–16', start: '15:00', end: '16:00' },
  { label: '16–17', start: '16:00', end: '17:00' },
  { label: '17–18', start: '17:00', end: '18:00' },
];

export const TIME_START_OPTIONS = [
  '08:00', '09:00', '10:00', '11:00', '12:00',
  '13:00', '14:00', '15:00', '16:00', '17:00',
];

export const TIME_END_OPTIONS = [
  '09:00', '10:00', '11:00', '12:00', '13:00',
  '14:00', '15:00', '16:00', '17:00', '18:00',
];

export const DAY_NAMES = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'];
export const DAY_SHORT = ['Aha', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'];
export const MONTH_SHORT = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];

export const FACILITY_OPTIONS = [
  'PROJECTOR',
  'KOMPUTER',
  'LAYAR PUTIH',
  'PA SYSTEM / MIKROFON',
  'PAPAN PUTIH',
  'WIFI / LAN',
  'PENGHAWA DINGIN',
  'Tiada Projektor',
  'Tiada Komputer',
] as const;

export const DATA_DICTIONARY: DataFieldSpec[] = [
  // BILIK (Master Rooms)
  { entity: 'Bilik', field: 'code', label: 'Kod Bilik', dataType: 'string (unik)', sharePointType: 'Single line of text', requirement: 'Wajib', description: 'Kod pengenalan rasmi bilik dari SharePoint.', validation: 'Unik, format R01–R99', example: 'R01, R14, R53' },
  { entity: 'Bilik', field: 'title', label: 'Nama Pendek Bilik', dataType: 'string (unik)', sharePointType: 'Title (Single line)', requirement: 'Wajib', description: 'Nama ringkas yang dipaparkan pada jadual, kad bilik dan rujukan tempahan.', validation: 'Tidak boleh kosong, unik', example: 'KBT 1, DKU, MK2-1' },
  { entity: 'Bilik', field: 'driveTitle', label: 'Alias / Nama Drive', dataType: 'string', sharePointType: 'Single line of text', requirement: 'Pilihan', description: 'Nama alternatif bilik dalam fail Excel / SharePoint lama untuk carian.', validation: 'Teks bebas', example: 'Dewan Kuliah Utama' },
  { entity: 'Bilik', field: 'fullName', label: 'Nama Penuh Bilik', dataType: 'string', sharePointType: 'Single line of text', requirement: 'Wajib', description: 'Nama rasmi penuh bilik bagi cetakan dan popup detail.', validation: 'Teks bebas', example: 'Auditorium Pasum@pps' },
  { entity: 'Bilik', field: 'mainBlock', label: 'MainBlock', dataType: 'enum (5 blok)', sharePointType: 'Choice', requirement: 'Wajib', description: 'Kumpulan blok bangunan untuk penapis & laporan penggunaan.', validation: 'Kompleks Utama / Pusat Asasi RPKJ / Dewan / Bilik Mesyuarat / Makmal Komputer', example: 'Pusat Asasi RPKJ' },
  { entity: 'Bilik', field: 'pic', label: 'Penjaga Bilik (PIC)', dataType: 'string / lookup', sharePointType: 'Person or Group', requirement: 'Wajib', description: 'Pegawai bertanggungjawab bagi kunci, penyelenggaraan & pengesahan bilik.', validation: 'Wajib dipadankan dengan direktori PIC', example: 'MUHAMAD ZUBIR BIN ABD MANAF / 31', currentGap: 'Hanya ada nama & no. sambungan; e-mel rasmi perlu ditambah.' },
  { entity: 'Bilik', field: 'desc', label: 'Kapasiti (pax) & Kemudahan', dataType: 'string / JSON', sharePointType: 'Multiple lines / Number + MultiChoice', requirement: 'Wajib', description: 'Maklumat kapasiti tempat duduk dan fasiliti tersedia (projektor, komputer, layar putih, PA).', validation: 'Format disyorkan: "60 pax · PROJECTOR · KOMPUTER"', example: '55pax · PROJECTOR · KOMPUTER · LAYAR PUTIH', currentGap: '48 daripada 55 bilik masih belum ada data kapasiti & kemudahan.' },
  { entity: 'Bilik', field: 'status', label: 'Status Operasi Bilik', dataType: 'enum', sharePointType: 'Choice', requirement: 'Wajib', description: 'Menentukan sama ada bilik boleh ditempah atau ditutup sementara.', validation: 'Aktif | Penyelenggaraan', example: 'Aktif' },
  { entity: 'Bilik', field: 'maintNote', label: 'Nota Penyelenggaraan', dataType: 'string', sharePointType: 'Multiple lines of text', requirement: 'Pilihan', description: 'Penerangan sebab penutupan atau kerja baik pulih yang sedang dijalankan.', validation: 'Disyorkan wajib jika Status = Penyelenggaraan', example: 'Penyaman udara sedang diservis hingga 25 Dis' },
  { entity: 'Bilik', field: 'path', label: 'Laluan Sumber (SharePoint)', dataType: 'string', sharePointType: 'Single line of text', requirement: 'Auto', description: 'Rujukan lokasi senarai asal bagi tujuan migrasi / integrasi.', validation: 'Dijana / tetap daripada sumber', example: 'sites/AppsRoomBooking/Lists/Room' },

  // TEMPAHAN (Bookings)
  { entity: 'Tempahan', field: 'ID', label: 'ID Tempahan', dataType: 'string (PK)', sharePointType: 'Single line / Auto ID', requirement: 'Auto', description: 'Kod rujukan unik setiap sesi tempahan.', validation: 'Format B001, B002, ...', example: 'B001' },
  { entity: 'Tempahan', field: 'Date', label: 'Tarikh Sesi', dataType: 'YYYY-MM-DD', sharePointType: 'Date Only', requirement: 'Wajib', description: 'Tarikh bilik digunakan bagi sesi tersebut.', validation: 'Format ISO sah, elakkan cuti umum jika ditetapkan', example: '2026-12-21' },
  { entity: 'Tempahan', field: 'Room', label: 'Bilik Ditempah', dataType: 'string (FK)', sharePointType: 'Lookup → Bilik.title', requirement: 'Wajib', description: 'Merujuk kepada nama pendek bilik dalam senarai induk.', validation: 'Mesti wujud dalam 55 bilik & berstatus Aktif', example: 'KBT 1' },
  { entity: 'Tempahan', field: 'MainBlock', label: 'MainBlock', dataType: 'enum', sharePointType: 'Lookup / Auto', requirement: 'Auto', description: 'Disalin secara automatik daripada bilik yang dipilih.', validation: 'Auto-isi dari Master Bilik', example: 'Kompleks Utama' },
  { entity: 'Tempahan', field: 'StartTime', label: 'Masa Mula', dataType: 'HH:MM', sharePointType: 'Single line / Choice', requirement: 'Wajib', description: 'Waktu mula penggunaan bilik (slot per jam 08:00–17:00).', validation: 'Format 24 jam, mesti < EndTime', example: '09:00' },
  { entity: 'Tempahan', field: 'EndTime', label: 'Masa Tamat', dataType: 'HH:MM', sharePointType: 'Single line / Choice', requirement: 'Wajib', description: 'Waktu tamat penggunaan bilik (09:00–18:00).', validation: 'Format 24 jam, mesti > StartTime', example: '11:00' },
  { entity: 'Tempahan', field: 'Hours', label: 'Tempoh (Jam)', dataType: 'number', sharePointType: 'Number (2 dp)', requirement: 'Auto', description: 'Jumlah jam sesi yang dikira automatik untuk laporan.', validation: '(EndTime - StartTime) / 60', example: '2' },
  { entity: 'Tempahan', field: 'Purpose', label: 'Tujuan Tempahan', dataType: 'string', sharePointType: 'Single line of text', requirement: 'Wajib', description: 'Tajuk kuliah, bengkel, mesyuarat atau program.', validation: 'Minimum 3 aksara', example: 'Kuliah Asas Pengaturcaraan' },
  { entity: 'Tempahan', field: 'PIC', label: 'Nama Pemohon', dataType: 'string', sharePointType: 'Person or Group / Text', requirement: 'Wajib', description: 'Nama penuh pegawai/pensyarah yang membuat tempahan.', validation: 'Tidak boleh kosong', example: 'Dr. Amir bin Razak' },
  { entity: 'Tempahan', field: 'Unit', label: 'Unit / Bahagian / Fakulti', dataType: 'string', sharePointType: 'Choice / Text', requirement: 'Pilihan', description: 'Bahagian atau unit pemohon untuk analisis penggunaan mengikut jabatan.', validation: 'Disyorkan wajib apabila go-live', example: 'Unit Matematik', currentGap: 'Masih kosong pada rekod demo; dicadang dijadikan senarai dropdown rasmi.' },
  { entity: 'Tempahan', field: 'Phone', label: 'No. Telefon / Samb.', dataType: 'string', sharePointType: 'Single line of text', requirement: 'Pilihan', description: 'Nombor untuk dihubungi segera oleh penjaga bilik.', validation: 'Format telefon Malaysia / sambungan dalaman', example: '03-7967 1012 / Samb. 244', currentGap: 'Disyorkan wajib semasa operasi sebenar.' },
  { entity: 'Tempahan', field: 'Email', label: 'E-mel Rasmi Pemohon', dataType: 'email', sharePointType: 'Single line (Email)', requirement: 'Pilihan', description: 'Untuk penghantaran notifikasi pengesahan / penolakan automatik.', validation: 'Format e-mel sah (@um.edu.my)', example: 'fail.pasum@um.edu.my', currentGap: 'Wajib jika notifikasi Power Automate / e-mel diaktifkan.' },
  { entity: 'Tempahan', field: 'Notes', label: 'Catatan Tambahan', dataType: 'string', sharePointType: 'Multiple lines of text', requirement: 'Pilihan', description: 'Keperluan khas seperti susunan meja, mikrofon, atau peralatan tambahan.', validation: 'Teks bebas', example: 'Susunan U-shape + 2 mikrofon tanpa wayar' },
  { entity: 'Tempahan', field: 'Recurrence', label: 'Jenis Tempahan', dataType: 'enum', sharePointType: 'Choice', requirement: 'Auto', description: 'Menentukan sama ada tempahan sekali, harian, atau mingguan.', validation: 'Once | Daily | Weekly', example: 'Weekly' },
  { entity: 'Tempahan', field: 'SeriesID', label: 'ID Siri Berulang', dataType: 'string', sharePointType: 'Single line of text', requirement: 'Auto', description: 'Menghubungkan semua sesi di bawah satu tempahan Daily/Weekly.', validation: 'Format S001, kosong jika Once', example: 'S001' },
  { entity: 'Tempahan', field: 'ApprovalStatus', label: 'Status Pengesahan', dataType: 'enum', sharePointType: 'Choice', requirement: 'Auto', description: 'Status aliran kerja kelulusan oleh Penjaga Bilik atau Admin.', validation: 'Menunggu | Disahkan | Ditolak', example: 'Menunggu' },
  { entity: 'Tempahan', field: 'RejectReason', label: 'Sebab Penolakan', dataType: 'string', sharePointType: 'Multiple lines of text', requirement: 'Pilihan', description: 'Catatan sebab sekiranya permohonan ditolak oleh pelulus.', validation: 'Diisi apabila ApprovalStatus = Ditolak', example: 'Bertindih dengan peperiksaan rasmi.' },
  { entity: 'Tempahan', field: 'IsMine', label: 'Penanda Milik Pengguna', dataType: 'Yes | No', sharePointType: 'Boolean / User Email', requirement: 'Auto', description: 'Dalam produksi digantikan dengan Created By / E-mel Login SSO.', validation: 'Yes | No (dalam prototaip)', example: 'Yes' },

  // PENJAGA BILIK (PIC)
  { entity: 'Penjaga Bilik', field: 'picName', label: 'Nama Penuh & No. Samb.', dataType: 'string (PK)', sharePointType: 'Person or Group', requirement: 'Wajib', description: 'Nama penuh penjaga bilik berserta nombor sambungan dalaman.', validation: 'Unik bagi setiap profil PIC', example: 'MUHAMAD ZUBIR BIN ABD MANAF / 31' },
  { entity: 'Penjaga Bilik', field: 'email', label: 'E-mel Rasmi PIC', dataType: 'email', sharePointType: 'Single line (Email)', requirement: 'Wajib', description: 'Alamat e-mel rasmi untuk terima notifikasi tempahan baharu.', validation: 'Format @um.edu.my', example: 'zubir@um.edu.my', currentGap: 'Tiada dalam fail asal — perlu dilengkapi di tab Maklumat PIC.' },
  { entity: 'Penjaga Bilik', field: 'phone', label: 'No. Telefon / Sambungan', dataType: 'string', sharePointType: 'Single line of text', requirement: 'Wajib', description: 'Nombor telefon terus/WhatsApp operasi untuk kecemasan bilik.', validation: 'Format nombor Malaysia / sambungan', example: '03-7967 xxxx (Samb. 31)', currentGap: 'Hanya ada kod sambungan 2 digit.' },
  { entity: 'Penjaga Bilik', field: 'backupPic', label: 'Pelulus Gantian (Backup)', dataType: 'string', sharePointType: 'Person or Group', requirement: 'Pilihan', description: 'Pegawai pengganti sekiranya PIC utama bercuti / berkursus.', validation: 'Nama pegawai dalam senarai PIC', example: 'MUHAMMAD SYAMIEL BIN ZULKIFLE / 30', currentGap: 'Belum ditetapkan dalam data asal.' },

  // TETAPAN SISTEM
  { entity: 'Tetapan', field: 'requireApproval', label: 'Mod Pengesahan', dataType: 'boolean', sharePointType: 'Yes/No', requirement: 'Wajib', description: 'True = Manual (status awal Menunggu). False = Automatik Disahkan.', validation: 'true | false', example: 'true' },
  { entity: 'Tetapan', field: 'staffName', label: 'Nama Pengguna Staf Semasa', dataType: 'string', sharePointType: 'SSO / Office 365 User', requirement: 'Wajib', description: 'Nama lalai pengisi borang (akan diambil dari akaun UM semasa go-live).', validation: 'Tidak boleh kosong', example: 'Saya (Demo)' },

  // LOG AUDIT
  { entity: 'Log Audit', field: 'ts', label: 'Cap Masa', dataType: 'YYYY-MM-DD HH:MM', sharePointType: 'Date and Time', requirement: 'Auto', description: 'Tarikh dan masa tepat tindakan dijalankan.', validation: 'Auto dijana sistem', example: '2026-12-21 08:00' },
  { entity: 'Log Audit', field: 'role', label: 'Peranan Pelakon', dataType: 'enum', sharePointType: 'Choice', requirement: 'Auto', description: 'Skop peranan semasa tindakan dibuat.', validation: 'Staf | Penjaga Bilik | Admin', example: 'Penjaga Bilik' },
  { entity: 'Log Audit', field: 'actor', label: 'Nama Pelakon', dataType: 'string', sharePointType: 'Single line of text', requirement: 'Auto', description: 'Pengguna yang membuat perubahan data.', validation: 'Auto dari profil / borang', example: 'En. Zubir / 31' },
  { entity: 'Log Audit', field: 'action', label: 'Jenis Tindakan', dataType: 'string', sharePointType: 'Choice', requirement: 'Auto', description: 'Kategori aktiviti untuk semakan audit.', validation: 'Tempahan Baharu / Sahkan / Tolak / Edit / Padam / Kemaskini Bilik', example: 'Sahkan Tempahan' },
  { entity: 'Log Audit', field: 'detail', label: 'Butiran Ringkas', dataType: 'string', sharePointType: 'Multiple lines of text', requirement: 'Auto', description: 'Ringkasan ID rekod, bilik atau sebab perubahan.', validation: 'Teks bebas', example: 'B002 (BT 1) disahkan.' },
];

export const DEFAULT_LAUNCH_CHECKLIST: ChecklistItem[] = [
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
  { id: 'c12', category: 'Teknikal & Migrasi', title: 'Sahkan platform storan produksi (SharePoint / Firestore / SQL)', owner: 'Unit IT', priority: 'Tinggi', description: 'Prototaip ini guna localStorage; untuk guna ramai secara serentak, sambung ke pangkalan data berpusat.', done: false },
];
