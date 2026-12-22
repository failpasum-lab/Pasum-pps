export type Role = 'staf' | 'pic' | 'admin' | 'data';

export type StafTab = 'sched' | 'mine';
export type PicTab = 'ops' | 'rooms' | 'sched';
export type AdminTab = 'summary' | 'all' | 'rooms' | 'settings';
export type DataTab = 'sheet' | 'schema' | 'audit' | 'pics' | 'checklist';

export type Recurrence = 'Once' | 'Daily' | 'Weekly';
export type ApprovalStatus = 'Menunggu' | 'Disahkan' | 'Ditolak';
export type RoomStatus = 'Aktif' | 'Penyelenggaraan';

export type MainBlock =
  | 'Kompleks Utama'
  | 'Pusat Asasi RPKJ'
  | 'Dewan'
  | 'Bilik Mesyuarat'
  | 'Makmal Komputer';

export interface MasterRoom {
  id: number;
  code: string;
  title: string;
  driveTitle: string;
  fullName: string;
  driveFullName: string;
  mainBlock: MainBlock;
  pic: string;
  desc: string;
  path: string;
}

export interface RoomOverride {
  mainBlock?: MainBlock;
  fullName?: string;
  pic?: string;
  desc?: string;
  status?: RoomStatus;
  maintNote?: string;
}

export interface Room extends MasterRoom {
  status: RoomStatus;
  maintNote: string;
}

export interface Booking {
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

export interface PicContact {
  email: string;
  phone: string;
  backupPic: string;
  notes: string;
}

export interface Settings {
  requireApproval: boolean;
  staffName: string;
}

export interface AuditLog {
  ts: string;
  role: string;
  actor: string;
  action: string;
  detail: string;
}

export type SchemaEntity =
  | 'Bilik'
  | 'Tempahan'
  | 'Penjaga Bilik'
  | 'Tetapan'
  | 'Log Audit';

export type RequirementLevel = 'Wajib' | 'Pilihan' | 'Auto';

export interface DataFieldSpec {
  entity: SchemaEntity;
  field: string;
  label: string;
  dataType: string;
  sharePointType: string;
  requirement: RequirementLevel;
  description: string;
  validation: string;
  example: string;
  currentGap?: string;
}

export interface ChecklistItem {
  id: string;
  category: string;
  title: string;
  owner: string;
  priority: 'Tinggi' | 'Sederhana' | 'Rendah';
  description: string;
  done: boolean;
}

export interface BookingModalPrefill {
  room?: string;
  date?: string;
  start?: string;
  end?: string;
  mode?: 'Daily' | 'Weekly';
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warn' | 'error';
}
