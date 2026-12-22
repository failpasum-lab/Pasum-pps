import {
  AuditLog,
  Booking,
  ChecklistItem,
  PicContact,
  RoomOverride,
  Settings,
} from '../types';
import { getValidIdToken } from '../auth/googleAuth';

export interface ServerStateSnapshot {
  version: number;
  bookings: Booking[];
  roomOverrides: Record<string, RoomOverride>;
  settings: Settings;
  logs: AuditLog[];
  picContacts: Record<string, PicContact>;
  checklist: ChecklistItem[];
  onlineCount: number;
  capacity: number;
}

export interface ApiError extends Error {
  status?: number;
  conflicts?: { date: string; id: string; applicant: string; time: string }[];
}

async function apiJson<T>(
  url: string,
  init?: RequestInit,
  retryOn401 = true
): Promise<T> {
  const idToken = await getValidIdToken(!retryOn401);
  if (!idToken) {
    const err = new Error('Sesi log masuk telah tamat. Sila log masuk semula.') as ApiError;
    err.status = 401;
    throw err;
  }

  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401 && retryOn401) {
    return apiJson<T>(url, init, false);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Ralat rangkaian (${res.status})`) as ApiError;
    err.status = res.status;
    err.conflicts = data.conflicts;
    throw err;
  }
  return data as T;
}

export function fetchState(): Promise<ServerStateSnapshot> {
  return apiJson<ServerStateSnapshot>('/api/state');
}

export function createBookingsApi(payload: {
  dates: string[];
  Room: string;
  StartTime: string;
  EndTime: string;
  Purpose: string;
  Recurrence: 'Once' | 'Daily' | 'Weekly';
  role: string;
  skipConflicts: boolean;
}): Promise<{ created: Booking[]; skippedCount: number; version: number }> {
  return apiJson('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateBookingApi(
  id: string,
  patch: Partial<Booking> & {
    actorRole?: string;
    actionLabel?: string;
    logDetail?: string;
  }
): Promise<{ booking: Booking; version: number }> {
  return apiJson(`/api/bookings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function deleteBookingApi(
  id: string,
  actorRole: string
): Promise<{ id: string; version: number }> {
  const q = new URLSearchParams({ role: actorRole });
  return apiJson(`/api/bookings/${encodeURIComponent(id)}?${q.toString()}`, {
    method: 'DELETE',
  });
}

export function deleteSeriesApi(
  seriesId: string,
  actorRole: string
): Promise<{ seriesId: string; removed: number; version: number }> {
  const q = new URLSearchParams({ role: actorRole });
  return apiJson(`/api/series/${encodeURIComponent(seriesId)}?${q.toString()}`, {
    method: 'DELETE',
  });
}

export function updateRoomApi(
  title: string,
  override: RoomOverride & { actorRole?: string }
): Promise<{ title: string; override: RoomOverride; version: number }> {
  return apiJson(`/api/rooms/${encodeURIComponent(title)}`, {
    method: 'PATCH',
    body: JSON.stringify(override),
  });
}

export function bulkUpdateRoomsApi(
  updates: Record<string, RoomOverride>
): Promise<{ count: number; version: number }> {
  return apiJson('/api/rooms/bulk', {
    method: 'POST',
    body: JSON.stringify({ updates }),
  });
}

export function updateSettingsApi(
  settings: Settings
): Promise<{ settings: Settings; version: number }> {
  return apiJson('/api/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
}

export function updatePicContactApi(
  picName: string,
  contact: PicContact
): Promise<{ picName: string; contact: PicContact; version: number }> {
  return apiJson('/api/pics', {
    method: 'PUT',
    body: JSON.stringify({ picName, contact }),
  });
}

export function updateChecklistApi(
  checklist: ChecklistItem[]
): Promise<{ checklist: ChecklistItem[]; version: number }> {
  return apiJson('/api/checklist', {
    method: 'PUT',
    body: JSON.stringify({ checklist }),
  });
}

export function clearLogsApi(): Promise<{ version: number }> {
  return apiJson('/api/logs', { method: 'DELETE' });
}

export function importBackupApi(payload: {
  bookings: Booking[];
  roomOverrides?: Record<string, RoomOverride>;
  settings?: Settings;
}): Promise<{ version: number; count: number }> {
  return apiJson('/api/import', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function resetDemoApi(): Promise<{ version: number }> {
  return apiJson('/api/reset', { method: 'POST' });
}

export async function downloadDataCollectionWorkbookApi(
  retryOn401 = true
): Promise<void> {
  const idToken = await getValidIdToken(!retryOn401);
  if (!idToken) {
    const err = new Error('Sesi log masuk telah tamat. Sila log masuk semula.') as ApiError;
    err.status = 401;
    throw err;
  }
  const res = await fetch('/api/export/sheet-pengumpulan-data.xlsx', {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (res.status === 401 && retryOn401) {
    return downloadDataCollectionWorkbookApi(false);
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(
      data.error || `Gagal menjana fail Excel (${res.status})`
    ) as ApiError;
    err.status = res.status;
    throw err;
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Sheet_Pengumpulan_Data_Pasum_pps.xlsx';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 250);
}

export async function importDataCollectionWorkbookApi(
  fileBase64: string
): Promise<{ roomsUpdated: number; picsUpdated: number; version: number }> {
  return apiJson('/api/import/sheet-pengumpulan-data', {
    method: 'POST',
    body: JSON.stringify({ fileBase64 }),
  });
}
