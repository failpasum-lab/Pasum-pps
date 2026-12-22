/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarCheck2,
  CalendarDays,
  Database,
  LayoutDashboard,
  LogOut,
  Plus,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import {
  AdminTab,
  AuditLog,
  Booking,
  BookingModalPrefill,
  ChecklistItem,
  DataTab,
  PicContact,
  PicTab,
  Role,
  RoomOverride,
  Settings,
  StafTab,
  ToastItem,
} from './types';
import {
  ALL_PICS,
  DATA_DICTIONARY,
  DEFAULT_DATE,
  DEFAULT_LAUNCH_CHECKLIST,
  DEFAULT_SETTINGS,
} from './data/masterData';
import {
  formatDateMY,
  getAllRooms,
  normalizeBooking,
  parseRoomCsvUpdate,
} from './utils/bookingUtils';
import {
  ApiError,
  ServerStateSnapshot,
  bulkUpdateRoomsApi,
  clearLogsApi,
  createBookingsApi,
  deleteBookingApi,
  deleteSeriesApi,
  downloadDataCollectionWorkbookApi,
  fetchState,
  importBackupApi,
  importDataCollectionWorkbookApi,
  resetDemoApi,
  updateBookingApi,
  updateChecklistApi,
  updatePicContactApi,
  updateRoomApi,
  updateSettingsApi,
} from './api/realtimeClient';
import { UmAuthUser, googleSignIn, initAuth, logout } from './auth/googleAuth';
import { UmSignInScreen } from './components/UmSignInScreen';
import { StafView } from './components/StafView';
import { PicView } from './components/PicView';
import { AdminView } from './components/AdminView';
import { DataRequirementsView } from './components/DataRequirementsView';
import {
  BookingModal,
  DeleteModal,
  DetailModal,
  RejectModal,
  ResetModal,
  RoomEditModal,
} from './components/Modals';

const STORAGE_ROLE_KEY = 'pasum_pps_v6_role';

function getInitials(name: string): string {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'UM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function App() {
  // Authentication state (gated behind UM Google account)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [umUser, setUmUser] = useState<UmAuthUser | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [role, setRole] = useState<Role>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_ROLE_KEY);
      if (saved === 'staf' || saved === 'pic' || saved === 'admin' || saved === 'data') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'staf';
  });

  const [stafTab, setStafTab] = useState<StafTab>('sched');
  const [picTab, setPicTab] = useState<PicTab>('ops');
  const [adminTab, setAdminTab] = useState<AdminTab>('summary');
  const [dataTab, setDataTab] = useState<DataTab>('sheet');

  const [rawBookings, setRawBookings] = useState<Booking[]>([]);
  const [roomOverrides, setRoomOverrides] = useState<Record<string, RoomOverride>>({});
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [picContacts, setPicContacts] = useState<Record<string, PicContact>>({});
  const [checklist, setChecklist] = useState<ChecklistItem[]>(DEFAULT_LAUNCH_CHECKLIST);

  // Real-time connection & presence state
  const [connStatus, setConnStatus] = useState<'connecting' | 'live' | 'reconnecting'>(
    'connecting'
  );
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [capacity, setCapacity] = useState<number>(100);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const [stafDate, setStafDate] = useState(DEFAULT_DATE);
  const [stafMode, setStafMode] = useState<'Daily' | 'Weekly'>('Daily');
  const [picSelected, setPicSelected] = useState('');

  // Modal states
  const [detailId, setDetailId] = useState<string | null>(null);
  const [bookingModalState, setBookingModalState] = useState<{
    open: boolean;
    editId: string | null;
    prefill: BookingModalPrefill;
  }>({ open: false, editId: null, prefill: {} });
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [editingRoomTitle, setEditingRoomTitle] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const picSaveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastVersionRef = useRef<number>(0);

  const toast = useCallback(
    (message: string, type: ToastItem['type'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  // Listen to Firebase Auth state (UM Google accounts only)
  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser) => {
        setUmUser(signedInUser);
        setAvatarFailed(false);
        setNeedsAuth(false);
        setAuthNotice(null);
        setIsCheckingAuth(false);
      },
      (reason) => {
        setUmUser(null);
        setNeedsAuth(true);
        setRawBookings([]);
        setLogs([]);
        if (reason) setAuthNotice(reason);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  const handleGoogleLogin = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    try {
      const res = await googleSignIn();
      setUmUser(res.user);
      setAvatarFailed(false);
      setNeedsAuth(false);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Log masuk dibatalkan atau disekat. Sila benarkan pop-up dan cuba semula.';
      setAuthNotice(msg);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await logout().catch(() => undefined);
    setUmUser(null);
    setNeedsAuth(true);
    setRawBookings([]);
    setLogs([]);
    lastVersionRef.current = 0;
  };

  const handleAuthError = useCallback(async (err: unknown) => {
    const apiErr = err as ApiError;
    if (apiErr.status === 401 || apiErr.status === 403) {
      setAuthNotice(
        apiErr.message || 'Sesi akaun Google UM telah tamat. Sila log masuk semula.'
      );
      await logout().catch(() => undefined);
      setUmUser(null);
      setNeedsAuth(true);
      return true;
    }
    return false;
  }, []);

  // Compute ownership strictly from signed-in UM Google account
  const bookings = useMemo<Booking[]>(() => {
    const myUid = umUser?.uid || '';
    const myEmail = (umUser?.email || '').toLowerCase();
    return rawBookings.map((b) => {
      const isOwned =
        (Boolean(myUid) && Boolean(b.OwnerClientId) && b.OwnerClientId === myUid) ||
        (Boolean(myEmail) && Boolean(b.Email) && b.Email.toLowerCase() === myEmail);
      return {
        ...b,
        IsMine: isOwned ? 'Yes' : 'No',
      };
    });
  }, [rawBookings, umUser]);

  const rooms = useMemo(() => getAllRooms(roomOverrides), [roomOverrides]);

  const applySnapshot = useCallback((snap: ServerStateSnapshot) => {
    lastVersionRef.current = snap.version;
    setRawBookings(Array.isArray(snap.bookings) ? snap.bookings.map(normalizeBooking) : []);
    setRoomOverrides(
      snap.roomOverrides && typeof snap.roomOverrides === 'object' ? snap.roomOverrides : {}
    );
    setSettings({ ...DEFAULT_SETTINGS, ...(snap.settings || {}) });
    setLogs(Array.isArray(snap.logs) ? snap.logs : []);
    setPicContacts(
      snap.picContacts && typeof snap.picContacts === 'object' ? snap.picContacts : {}
    );
    setChecklist(
      Array.isArray(snap.checklist) && snap.checklist.length > 0
        ? snap.checklist
        : DEFAULT_LAUNCH_CHECKLIST
    );
    if (typeof snap.onlineCount === 'number') setOnlineCount(snap.onlineCount);
    if (typeof snap.capacity === 'number') setCapacity(snap.capacity);
  }, []);

  const refreshAuthoritativeState = useCallback(async () => {
    try {
      const snap = await fetchState();
      applySnapshot(snap);
    } catch (err) {
      await handleAuthError(err);
    }
  }, [applySnapshot, handleAuthError]);

  // Persist role preference locally
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ROLE_KEY, role);
    } catch {
      // ignore
    }
  }, [role]);

  // Clean up debounced timers on unmount
  useEffect(() => {
    const timers = picSaveTimers.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, []);

  // Connect to non-PII SSE invalidation stream only while authenticated
  useEffect(() => {
    if (needsAuth || !umUser) return;

    let closed = false;
    refreshAuthoritativeState();

    const es = new EventSource('/api/events');

    const scheduleSync = (incomingVersion?: number) => {
      if (incomingVersion !== undefined && incomingVersion <= lastVersionRef.current) {
        return;
      }
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => {
        if (!closed) refreshAuthoritativeState();
      }, 90);
    };

    const parseJson = (ev: MessageEvent) => {
      try {
        return JSON.parse(ev.data);
      } catch {
        return null;
      }
    };

    es.addEventListener('sync', (ev) => {
      if (closed) return;
      const data = parseJson(ev as MessageEvent);
      setConnStatus('live');
      if (data && typeof data.onlineCount === 'number') setOnlineCount(data.onlineCount);
      if (data && typeof data.capacity === 'number') setCapacity(data.capacity);
      if (data && typeof data.version === 'number') scheduleSync(data.version);
    });

    es.addEventListener('presence', (ev) => {
      if (closed) return;
      const data = parseJson(ev as MessageEvent);
      if (data && typeof data.onlineCount === 'number') setOnlineCount(data.onlineCount);
      if (data && typeof data.capacity === 'number') setCapacity(data.capacity);
      if (data && typeof data.version === 'number' && data.version > lastVersionRef.current) {
        scheduleSync(data.version);
      }
    });

    es.onopen = () => {
      if (!closed) setConnStatus('live');
    };

    es.onerror = () => {
      if (!closed) setConnStatus('reconnecting');
    };

    const onVisibility = () => {
      if (!closed && document.visibilityState === 'visible') {
        refreshAuthoritativeState();
      }
    };
    const onOnline = () => {
      if (!closed) refreshAuthoritativeState();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);

    return () => {
      closed = true;
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      es.close();
    };
  }, [needsAuth, umUser, refreshAuthoritativeState]);

  // Body scroll lock when any modal is open
  const anyModalOpen =
    Boolean(detailId) ||
    bookingModalState.open ||
    Boolean(deleteId) ||
    Boolean(rejectId) ||
    Boolean(editingRoomTitle) ||
    resetOpen;

  useEffect(() => {
    document.body.style.overflow = anyModalOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [anyModalOpen]);

  // Escape closes topmost modal
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (resetOpen) setResetOpen(false);
      else if (editingRoomTitle) setEditingRoomTitle(null);
      else if (rejectId) setRejectId(null);
      else if (deleteId) setDeleteId(null);
      else if (bookingModalState.open)
        setBookingModalState({ open: false, editId: null, prefill: {} });
      else if (detailId) setDetailId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [resetOpen, editingRoomTitle, rejectId, deleteId, bookingModalState.open, detailId]);

  const allPendingCount = useMemo(
    () => bookings.filter((b) => b.ApprovalStatus === 'Menunggu').length,
    [bookings]
  );

  const picPendingCount = useMemo(() => {
    const set = new Set(
      rooms.filter((r) => !picSelected || r.pic === picSelected).map((r) => r.title)
    );
    return bookings.filter(
      (b) => b.ApprovalStatus === 'Menunggu' && set.has(b.Room)
    ).length;
  }, [bookings, rooms, picSelected]);

  const myBookingCount = useMemo(
    () => bookings.filter((b) => b.IsMine === 'Yes').length,
    [bookings]
  );

  const openQuickBook = (prefill: BookingModalPrefill) => {
    setBookingModalState({
      open: true,
      editId: null,
      prefill: {
        mode: role === 'staf' ? stafMode : 'Daily',
        date: stafDate,
        ...prefill,
      },
    });
  };

  const openEditBooking = (id: string) => {
    setDetailId(null);
    setBookingModalState({ open: true, editId: id, prefill: {} });
  };

  const handleSaveNewSeries = async (
    dates: string[],
    payload: Omit<Booking, 'ID' | 'Date' | 'SeriesID' | 'ApprovalStatus' | 'RejectReason'>,
    mode: 'Once' | 'Daily' | 'Weekly',
    _skippedCount: number,
    skipConflicts: boolean
  ) => {
    setSubmitting(true);
    try {
      const res = await createBookingsApi({
        dates,
        Room: payload.Room,
        StartTime: payload.StartTime,
        EndTime: payload.EndTime,
        Purpose: payload.Purpose,
        Recurrence: mode,
        role,
        skipConflicts,
      });

      lastVersionRef.current = res.version;
      setRawBookings((prev) => {
        const map = new Map<string, Booking>(prev.map((b) => [b.ID, b]));
        res.created.map(normalizeBooking).forEach((item) => map.set(item.ID, item));
        return Array.from(map.values());
      });
      setBookingModalState({ open: false, editId: null, prefill: {} });
      setStafDate(res.created[0]?.Date || dates[0]);
      const st = res.created[0]?.ApprovalStatus || 'Menunggu';
      toast(
        `${res.created.length} sesi disimpan (${st})${
          res.skippedCount > 0 ? `, ${res.skippedCount} dilangkau` : ''
        }.`,
        'success'
      );
      await refreshAuthoritativeState();
    } catch (err) {
      if (await handleAuthError(err)) return;
      const apiErr = err as ApiError;
      toast(apiErr.message || 'Gagal menyimpan tempahan.', 'error');
      if (apiErr.status === 409) {
        await refreshAuthoritativeState();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEditBooking = async (updated: Booking) => {
    setSubmitting(true);
    try {
      const actorRole =
        role === 'admin' ? 'Admin' : role === 'pic' ? 'Penjaga Bilik' : 'Staf';
      const res = await updateBookingApi(updated.ID, {
        Date: updated.Date,
        Room: updated.Room,
        StartTime: updated.StartTime,
        EndTime: updated.EndTime,
        Purpose: updated.Purpose,
        actorRole,
        actionLabel: 'Edit Tempahan',
        logDetail: `${updated.ID} (${updated.Room})`,
      });
      lastVersionRef.current = res.version;
      const saved = normalizeBooking(res.booking);
      setRawBookings((prev) => prev.map((b) => (b.ID === saved.ID ? saved : b)));
      setBookingModalState({ open: false, editId: null, prefill: {} });
      toast('Tempahan dikemas kini.', 'success');
      await refreshAuthoritativeState();
    } catch (err) {
      if (await handleAuthError(err)) return;
      const apiErr = err as ApiError;
      toast(apiErr.message || 'Gagal mengemas kini tempahan.', 'error');
      if (apiErr.status === 409) {
        await refreshAuthoritativeState();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveBooking = async (id: string) => {
    const b = bookings.find((x) => x.ID === id);
    if (!b) return;
    setSubmitting(true);
    try {
      const actorRole = role === 'admin' ? 'Admin' : 'Penjaga Bilik';
      const res = await updateBookingApi(id, {
        ApprovalStatus: 'Disahkan',
        RejectReason: '',
        actorRole,
        actionLabel: 'Sahkan Tempahan',
        logDetail: `${b.ID} (${b.Room})`,
      });
      lastVersionRef.current = res.version;
      const saved = normalizeBooking(res.booking);
      setRawBookings((prev) => prev.map((x) => (x.ID === saved.ID ? saved : x)));
      setDetailId(null);
      toast(`Tempahan ${b.ID} telah disahkan.`, 'success');
      await refreshAuthoritativeState();
    } catch (err) {
      if (await handleAuthError(err)) return;
      toast((err as ApiError).message || 'Gagal mengesahkan tempahan.', 'error');
      await refreshAuthoritativeState();
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReject = async (id: string, reason: string) => {
    const b = bookings.find((x) => x.ID === id);
    if (!b) return;
    setSubmitting(true);
    try {
      const actorRole = role === 'admin' ? 'Admin' : 'Penjaga Bilik';
      const res = await updateBookingApi(id, {
        ApprovalStatus: 'Ditolak',
        RejectReason: reason,
        actorRole,
        actionLabel: 'Tolak Tempahan',
        logDetail: `${b.ID}${reason ? ` — ${reason}` : ''}`,
      });
      lastVersionRef.current = res.version;
      const saved = normalizeBooking(res.booking);
      setRawBookings((prev) => prev.map((x) => (x.ID === saved.ID ? saved : x)));
      setRejectId(null);
      toast(`Tempahan ${b.ID} ditolak.`, 'warn');
      await refreshAuthoritativeState();
    } catch (err) {
      if (await handleAuthError(err)) return;
      toast((err as ApiError).message || 'Gagal menolak tempahan.', 'error');
      await refreshAuthoritativeState();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSingle = async (id: string) => {
    setSubmitting(true);
    try {
      const actorRole =
        role === 'admin' ? 'Admin' : role === 'pic' ? 'Penjaga Bilik' : 'Staf';
      await deleteBookingApi(id, actorRole);
      setRawBookings((prev) => prev.filter((b) => b.ID !== id));
      setDeleteId(null);
      toast(`Tempahan ${id} dipadam.`, 'warn');
      await refreshAuthoritativeState();
    } catch (err) {
      if (await handleAuthError(err)) return;
      toast((err as ApiError).message || 'Gagal memadam tempahan.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSeries = async (seriesId: string) => {
    setSubmitting(true);
    try {
      const actorRole =
        role === 'admin' ? 'Admin' : role === 'pic' ? 'Penjaga Bilik' : 'Staf';
      await deleteSeriesApi(seriesId, actorRole);
      setRawBookings((prev) => prev.filter((b) => b.SeriesID !== seriesId));
      setDeleteId(null);
      toast(`Siri ${seriesId} dipadam.`, 'warn');
      await refreshAuthoritativeState();
    } catch (err) {
      if (await handleAuthError(err)) return;
      toast((err as ApiError).message || 'Gagal memadam siri.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveRoom = async (title: string, override: RoomOverride) => {
    setSubmitting(true);
    try {
      const actorRole =
        role === 'admin' || role === 'data' ? 'Admin' : 'Penjaga Bilik';
      const res = await updateRoomApi(title, {
        ...override,
        actorRole,
      });
      lastVersionRef.current = res.version;
      setRoomOverrides((prev) => ({ ...prev, [title]: res.override }));
      setEditingRoomTitle(null);
      toast(`Maklumat ${title} disimpan.`, 'success');
      await refreshAuthoritativeState();
    } catch (err) {
      if (await handleAuthError(err)) return;
      toast((err as ApiError).message || 'Gagal mengemas kini bilik.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveSettings = async (next: Settings) => {
    try {
      const res = await updateSettingsApi(next);
      lastVersionRef.current = res.version;
      setSettings(res.settings);
      toast('Tetapan disimpan & disegerakkan kepada semua pengguna.', 'success');
    } catch (err) {
      if (await handleAuthError(err)) return;
      toast((err as ApiError).message || 'Gagal menyimpan tetapan.', 'error');
    }
  };

  const handleUpdatePicContact = (picName: string, next: PicContact) => {
    setPicContacts((prev) => ({ ...prev, [picName]: next }));
    if (picSaveTimers.current[picName]) {
      clearTimeout(picSaveTimers.current[picName]);
    }
    picSaveTimers.current[picName] = setTimeout(() => {
      updatePicContactApi(picName, next).catch((err) => {
        handleAuthError(err);
        toast('Gagal menyimpan maklumat PIC ke pelayan.', 'error');
      });
    }, 600);
  };

  const handleToggleChecklist = (id: string) => {
    setChecklist((prev) => {
      const next = prev.map((c) => (c.id === id ? { ...c, done: !c.done } : c));
      updateChecklistApi(next).catch((err) => {
        handleAuthError(err);
        toast('Gagal menyimpan status senarai semak.', 'error');
      });
      return next;
    });
  };

  const handleResetChecklist = () => {
    setChecklist(DEFAULT_LAUNCH_CHECKLIST);
    updateChecklistApi(DEFAULT_LAUNCH_CHECKLIST)
      .then(() => toast('Senarai semak dipulihkan ke asal.', 'info'))
      .catch((err) => {
        handleAuthError(err);
        toast('Gagal memulihkan senarai semak.', 'error');
      });
  };

  const handleImportJsonFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!Array.isArray(parsed.bookings)) throw new Error('Invalid JSON');
        const nextSettings =
          parsed.settings && typeof parsed.settings === 'object'
            ? {
                requireApproval:
                  typeof parsed.settings.requireApproval === 'boolean'
                    ? parsed.settings.requireApproval
                    : DEFAULT_SETTINGS.requireApproval,
                staffName:
                  typeof parsed.settings.staffName === 'string' &&
                  parsed.settings.staffName.trim()
                    ? parsed.settings.staffName.trim()
                    : DEFAULT_SETTINGS.staffName,
              }
            : undefined;

        await importBackupApi({
          bookings: parsed.bookings.map(normalizeBooking),
          roomOverrides:
            parsed.roomOverrides && typeof parsed.roomOverrides === 'object'
              ? parsed.roomOverrides
              : undefined,
          settings: nextSettings,
        });
        await refreshAuthoritativeState();
        toast('Sandaran JSON berjaya diimport ke pelayan.', 'success');
      } catch (err) {
        if (await handleAuthError(err)) return;
        toast('Fail JSON tidak sah.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleImportRoomsCsv = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const { updates, updatedCount } = parseRoomCsvUpdate(
        String(reader.result || '')
      );
      if (updatedCount === 0) {
        toast('Tiada rekod bilik sepadan ditemui dalam fail CSV.', 'warn');
        return;
      }
      try {
        const res = await bulkUpdateRoomsApi(updates);
        await refreshAuthoritativeState();
        toast(`${res.count} bilik berjaya dikemas kini ke pelayan.`, 'success');
      } catch (err) {
        if (await handleAuthError(err)) return;
        toast((err as ApiError).message || 'Gagal mengimport CSV bilik.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleDownloadDataSheet = async () => {
    try {
      toast('Menjana Sheet Pengumpulan Data (.xlsx)...', 'info');
      await downloadDataCollectionWorkbookApi();
      toast('Sheet Pengumpulan Data (.xlsx) berjaya dimuat turun.', 'success');
    } catch (err) {
      if (await handleAuthError(err)) return;
      toast(
        (err as ApiError).message || 'Gagal memuat turun fail Excel pengumpulan data.',
        'error'
      );
    }
  };

  const handleImportDataSheetXlsx = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const fileBase64 = String(reader.result || '');
        if (!fileBase64) throw new Error('Fail kosong');
        const res = await importDataCollectionWorkbookApi(fileBase64);
        await refreshAuthoritativeState();
        toast(
          `${res.roomsUpdated} bilik & ${res.picsUpdated} PIC dikemas kini daripada Sheet (.xlsx).`,
          'success'
        );
      } catch (err) {
        if (await handleAuthError(err)) return;
        toast(
          (err as ApiError).message || 'Gagal mengimport fail Excel (.xlsx).',
          'error'
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const handleQuickSaveRoomOverride = async (
    title: string,
    override: RoomOverride
  ): Promise<boolean> => {
    try {
      const res = await updateRoomApi(title, {
        ...override,
        actorRole: 'Admin',
      });
      lastVersionRef.current = res.version;
      setRoomOverrides((prev) => ({ ...prev, [title]: res.override }));
      toast(`Data ${title} disimpan.`, 'success');
      return true;
    } catch (err) {
      if (await handleAuthError(err)) return false;
      toast((err as ApiError).message || 'Gagal menyimpan data bilik.', 'error');
      return false;
    }
  };

  const handleResetDemo = async () => {
    setSubmitting(true);
    try {
      await resetDemoApi();
      setStafDate(DEFAULT_DATE);
      setResetOpen(false);
      await refreshAuthoritativeState();
      toast('Data demo asal dipulihkan.', 'success');
    } catch (err) {
      if (await handleAuthError(err)) return;
      toast((err as ApiError).message || 'Gagal menetapkan semula data.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // Loading state while verifying Google UM session
  if (isCheckingAuth) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center gap-3 text-slate-600 px-4">
        <div className="w-12 h-12 rounded-2xl btn-3d-navy inline-flex items-center justify-center">
          <CalendarCheck2 className="w-6 h-6 animate-pulse" />
        </div>
        <p className="text-sm font-medium">Menyemak sesi akaun Google UM...</p>
      </div>
    );
  }

  // Signed-out gate (UM Google accounts only)
  if (needsAuth || !umUser) {
    return (
      <UmSignInScreen
        onSignIn={handleGoogleLogin}
        isSigningIn={isSigningIn}
        notice={authNotice}
      />
    );
  }

  const detailBooking = detailId
    ? bookings.find((b) => b.ID === detailId) || null
    : null;
  const editBooking = bookingModalState.editId
    ? bookings.find((b) => b.ID === bookingModalState.editId) || null
    : null;
  const deleteBooking = deleteId
    ? bookings.find((b) => b.ID === deleteId) || null
    : null;
  const rejectBooking = rejectId
    ? bookings.find((b) => b.ID === rejectId) || null
    : null;
  const editingRoom = editingRoomTitle
    ? rooms.find((r) => r.title === editingRoomTitle) || null
    : null;

  const subTabs: { id: string; label: string; count?: number; highlight?: boolean }[] =
    role === 'staf'
      ? [
          { id: 'sched', label: 'Jadual & Bilik', count: rooms.length },
          { id: 'mine', label: 'Tempahan Saya', count: myBookingCount },
        ]
      : role === 'pic'
        ? [
            {
              id: 'ops',
              label: 'Pengesahan Tempahan',
              count: picPendingCount,
              highlight: picPendingCount > 0,
            },
            {
              id: 'rooms',
              label: 'Bilik Seliaan',
              count: rooms.filter((r) => !picSelected || r.pic === picSelected).length,
            },
            { id: 'sched', label: 'Jadual Seliaan' },
          ]
        : role === 'admin'
          ? [
              { id: 'summary', label: 'Ringkasan & Laporan' },
              {
                id: 'all',
                label: 'Semua Tempahan',
                count: allPendingCount || bookings.length,
                highlight: allPendingCount > 0,
              },
              { id: 'rooms', label: 'Bilik & PIC', count: rooms.length },
              { id: 'settings', label: 'Tetapan & Log', count: logs.length },
            ]
          : [
              { id: 'sheet', label: 'Sheet Pengumpulan', count: 8 },
              { id: 'schema', label: 'Kamusan & Skema', count: DATA_DICTIONARY.length },
              { id: 'audit', label: 'Audit 55 Bilik', count: rooms.length },
              { id: 'pics', label: 'Maklumat PIC', count: ALL_PICS.length },
              {
                id: 'checklist',
                label: 'Senarai Semak',
                count: checklist.filter((c) => !c.done).length,
                highlight: checklist.some((c) => !c.done),
              },
            ];

  const activeSubTab =
    role === 'staf'
      ? stafTab
      : role === 'pic'
        ? picTab
        : role === 'admin'
          ? adminTab
          : dataTab;

  const setActiveSubTab = (id: string) => {
    if (role === 'staf') setStafTab(id as StafTab);
    else if (role === 'pic') setPicTab(id as PicTab);
    else if (role === 'admin') setAdminTab(id as AdminTab);
    else setDataTab(id as DataTab);
  };

  const roleLabel =
    role === 'staf'
      ? 'Staf'
      : role === 'pic'
        ? 'Penjaga Bilik'
        : role === 'admin'
          ? 'Admin'
          : 'Senarai Data';

  const navItems: {
    id: Role;
    label: string;
    activeBtnCls: string;
    badge?: number;
    icon: typeof CalendarDays;
  }[] = [
    { id: 'staf', label: 'Staf', activeBtnCls: 'btn-3d-blue', icon: CalendarDays },
    {
      id: 'pic',
      label: 'Penjaga Bilik',
      activeBtnCls: 'btn-3d-emerald',
      badge: picPendingCount,
      icon: ShieldCheck,
    },
    {
      id: 'admin',
      label: 'Admin',
      activeBtnCls: 'btn-3d-navy',
      badge: allPendingCount,
      icon: LayoutDashboard,
    },
    { id: 'data', label: 'Senarai Data', activeBtnCls: 'btn-3d-amber', icon: Database },
  ];

  return (
    <div className="min-h-dvh text-slate-900">
      {/* Top 3D Header: Brand left + User Name (left) & Avatar (right) */}
      <header className="sticky top-0 z-40 header-3d pt-[env(safe-area-inset-top)] no-print">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          {/* Left: Brand */}
          <button
            type="button"
            onClick={() => setRole('staf')}
            className="min-h-[44px] inline-flex items-center gap-1.5 sm:gap-2 text-[#0f2942] whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl btn-3d-navy inline-flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-4 h-4 sm:w-5 sm:h-5" />
            </span>
            <span className="text-[15px] sm:text-lg font-extrabold tracking-tight">
              Pasum@pps
            </span>
          </button>

          {/* Right: User Name (left) + Avatar (right) + Logout */}
          <button
            type="button"
            onClick={handleSignOut}
            title={`Log keluar (${umUser.email})`}
            className="min-h-[44px] inline-flex items-center gap-1.5 sm:gap-2 pl-2.5 sm:pl-3 pr-2 py-1 rounded-2xl btn-3d text-slate-800 max-w-[175px] sm:max-w-[320px] min-w-0"
          >
            <span className="text-xs sm:text-sm font-bold text-[#0f2942] truncate">
              {umUser.name}
            </span>
            {umUser.photoURL && !avatarFailed ? (
              <img
                src={umUser.photoURL}
                alt={umUser.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
              />
            ) : (
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#0f2942] text-white text-[11px] sm:text-xs font-bold inline-flex items-center justify-center border-2 border-white shadow-sm shrink-0">
                {getInitials(umUser.name)}
              </span>
            )}
            <LogOut className="w-4 h-4 text-slate-500 shrink-0" />
          </button>
        </div>
      </header>

      {/* Print header */}
      <div className="hidden print-only border-b-2 border-black pb-2 mb-4 px-6 pt-4">
        <h2 className="text-lg font-bold m-0">Sistem Tempahan Bilik — Pasum@pps</h2>
        <div className="text-xs text-slate-700">
          Skrin: {roleLabel} · Tarikh Rujukan: {formatDateMY(stafDate)} · Pengguna:{' '}
          {umUser.name} ({umUser.email})
        </div>
      </div>

      <main className="max-w-[1440px] mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-[max(2.5rem,env(safe-area-inset-bottom))] space-y-3 sm:space-y-4">
        {/* 3D Action & Role Bar directly BELOW Header */}
        <section
          aria-label="Navigasi Peranan dan Tempahan"
          className="card-3d rounded-2xl p-2 sm:p-3 flex flex-col md:flex-row md:items-center md:justify-between gap-2 sm:gap-2.5 no-print"
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 md:flex md:flex-wrap items-center gap-1.5 sm:gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = role === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRole(item.id)}
                  className={`min-h-[46px] sm:min-h-[44px] px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap ${
                    active ? item.activeBtnCls : 'btn-3d text-slate-700'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className={`font-mono text-[10.5px] sm:text-[11px] font-bold tabular-nums px-1.5 py-0.5 rounded-md shrink-0 ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => openQuickBook({})}
            className="min-h-[48px] md:min-h-[44px] w-full md:w-auto px-5 py-2.5 rounded-xl btn-3d-navy text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Tempahan</span>
          </button>
        </section>

        {/* Contextual Sub-tabs + Real-time status + Print */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-0.5 no-print">
          <div className="min-w-0 flex items-center gap-1.5 overflow-x-auto no-scrollbar snap-x p-1.5 inset-3d rounded-2xl">
            {subTabs.map((t) => {
              const active = t.id === activeSubTab;
              const activeCls =
                role === 'pic'
                  ? 'btn-3d-emerald'
                  : role === 'data'
                    ? 'btn-3d-amber'
                    : role === 'admin'
                      ? 'btn-3d-navy'
                      : 'btn-3d-blue';
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveSubTab(t.id)}
                  className={`snap-start min-h-[42px] sm:min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-[13px] font-bold transition-all whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    active
                      ? activeCls
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <span>{t.label}</span>
                  {t.count !== undefined && (
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        active
                          ? 'opacity-95'
                          : t.highlight
                            ? 'text-orange-700 font-bold'
                            : 'text-slate-400'
                      }`}
                    >
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 text-xs text-slate-600">
            <span className="font-semibold tabular-nums px-3 py-1.5 rounded-xl card-3d-subtle text-[#0f2942]">
              {connStatus === 'live'
                ? `Langsung · ${onlineCount} aktif (kapasiti ${capacity})`
                : connStatus === 'reconnecting'
                  ? 'Menyambung semula...'
                  : 'Menyambung ke pelayan...'}
            </span>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl btn-3d text-xs font-bold text-slate-700 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Cetak
            </button>
          </div>
        </div>

        {/* Active View */}
        {role === 'staf' && (
          <StafView
            activeTab={stafTab}
            rooms={rooms}
            bookings={bookings}
            stafDate={stafDate}
            setStafDate={setStafDate}
            stafMode={stafMode}
            setStafMode={setStafMode}
            onQuickBook={openQuickBook}
            onOpenDetail={(id) => setDetailId(id)}
          />
        )}

        {role === 'pic' && (
          <PicView
            activeTab={picTab}
            rooms={rooms}
            bookings={bookings}
            picSelected={picSelected}
            setPicSelected={setPicSelected}
            onOpenDetail={(id) => setDetailId(id)}
            onOpenRoomEdit={(title) => setEditingRoomTitle(title)}
            onQuickBook={openQuickBook}
          />
        )}

        {role === 'admin' && (
          <AdminView
            activeTab={adminTab}
            setActiveTab={setAdminTab}
            rooms={rooms}
            bookings={bookings}
            settings={settings}
            onSaveSettings={handleSaveSettings}
            logs={logs}
            onClearLogs={() => {
              clearLogsApi()
                .then(() => {
                  setLogs([]);
                  toast('Log audit dikosongkan.', 'warn');
                })
                .catch((err) => {
                  handleAuthError(err);
                  toast('Gagal mengosongkan log audit.', 'error');
                });
            }}
            onOpenDetail={(id) => setDetailId(id)}
            onOpenRoomEdit={(title) => setEditingRoomTitle(title)}
            onQuickBook={openQuickBook}
            onOpenReset={() => setResetOpen(true)}
            onImportJsonFile={handleImportJsonFile}
            onJumpToPic={(pic) => {
              setPicSelected(pic);
              setRole('pic');
              setPicTab('ops');
            }}
            onToast={toast}
          />
        )}

        {role === 'data' && (
          <DataRequirementsView
            activeTab={dataTab}
            rooms={rooms}
            picContacts={picContacts}
            onUpdatePicContact={handleUpdatePicContact}
            checklist={checklist}
            onToggleChecklist={handleToggleChecklist}
            onResetChecklist={handleResetChecklist}
            onOpenRoomEdit={(title) => setEditingRoomTitle(title)}
            onImportRoomsCsv={handleImportRoomsCsv}
            onDownloadWorkbook={handleDownloadDataSheet}
            onImportWorkbook={handleImportDataSheetXlsx}
            onQuickSaveRoom={handleQuickSaveRoomOverride}
            onToast={toast}
          />
        )}
      </main>

      {/* MODALS */}
      {detailBooking && (
        <DetailModal
          booking={detailBooking}
          bookings={bookings}
          rooms={rooms}
          role={role}
          onClose={() => setDetailId(null)}
          onOpenDetail={(id) => setDetailId(id)}
          onEdit={openEditBooking}
          onDelete={(id) => {
            setDetailId(null);
            setDeleteId(id);
          }}
          onApprove={handleApproveBooking}
          onOpenReject={(id) => {
            setDetailId(null);
            setRejectId(id);
          }}
        />
      )}

      {bookingModalState.open && (
        <BookingModal
          editBooking={editBooking}
          prefill={bookingModalState.prefill}
          rooms={rooms}
          bookings={bookings}
          role={role}
          defaultStaffName={umUser.name}
          currentUserEmail={umUser.email}
          submitting={submitting}
          onClose={() =>
            setBookingModalState({ open: false, editId: null, prefill: {} })
          }
          onSaveEdit={handleSaveEditBooking}
          onSaveNewSeries={handleSaveNewSeries}
          onRequestDelete={(id) => {
            setBookingModalState({ open: false, editId: null, prefill: {} });
            setDeleteId(id);
          }}
          onToast={toast}
        />
      )}

      {deleteBooking && (
        <DeleteModal
          booking={deleteBooking}
          seriesCount={
            deleteBooking.SeriesID
              ? bookings.filter((b) => b.SeriesID === deleteBooking.SeriesID).length
              : 0
          }
          submitting={submitting}
          onClose={() => setDeleteId(null)}
          onDeleteSingle={handleDeleteSingle}
          onDeleteSeries={handleDeleteSeries}
        />
      )}

      {rejectBooking && (
        <RejectModal
          booking={rejectBooking}
          submitting={submitting}
          onClose={() => setRejectId(null)}
          onConfirmReject={handleConfirmReject}
        />
      )}

      {editingRoom && (
        <RoomEditModal
          room={editingRoom}
          canEditPic={role === 'admin' || role === 'data'}
          submitting={submitting}
          onClose={() => setEditingRoomTitle(null)}
          onSave={handleSaveRoom}
        />
      )}

      {resetOpen && (
        <ResetModal
          submitting={submitting}
          onClose={() => setResetOpen(false)}
          onConfirm={handleResetDemo}
        />
      )}

      {/* Toast notifications */}
      <div
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 left-3 md:left-auto md:right-4 z-[60] flex flex-col items-stretch md:items-end gap-2 pointer-events-none no-print"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold shadow-xl border-b-2 md:max-w-sm ${
              t.type === 'error'
                ? 'bg-rose-800 border-rose-950 text-white'
                : t.type === 'success'
                  ? 'bg-emerald-800 border-emerald-950 text-white'
                  : t.type === 'warn'
                    ? 'bg-amber-800 border-amber-950 text-white'
                    : 'bg-[#0f2942] border-[#061422] text-white'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
