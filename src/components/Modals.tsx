import { FormEvent, ReactNode, useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  Booking,
  BookingModalPrefill,
  MainBlock,
  Role,
  Room,
  RoomOverride,
  RoomStatus,
} from '../types';
import {
  ALL_PICS,
  BLOCK_ORDER,
  DAY_NAMES,
  DEFAULT_DATE,
  FACILITY_OPTIONS,
  MAX_WEEKLY_SESSIONS,
  SLOTS_1H,
  TIME_END_OPTIONS,
  TIME_START_OPTIONS,
} from '../data/masterData';
import {
  addDaysYMD,
  calcHours,
  extractCapacityPax,
  findConflict,
  fmtHours,
  formatDateMY,
  formatDateShort,
  formatYMD,
  getDow,
  isOverlap,
  nextId,
  parseFacilityTags,
  parseYMD,
  shortPicLabel,
} from '../utils/bookingUtils';
import { ApprovalLabel } from './ScheduleWidgets';

function ModalShell({
  title,
  onClose,
  size = 'md',
  footer,
  children,
}: {
  title: ReactNode;
  onClose: () => void;
  size?: 'sm' | 'md';
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`modal-3d rounded-t-3xl sm:rounded-3xl w-full ${
          size === 'sm' ? 'sm:max-w-md' : 'sm:max-w-2xl'
        } max-h-[92dvh] flex flex-col overflow-hidden`}
      >
        <div className="sm:hidden pt-2.5 pb-1 bg-slate-50 flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-slate-300" aria-hidden="true" />
        </div>
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <h3 className="text-[15px] font-bold text-[#0f2942] flex items-center gap-2 flex-wrap">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 sm:w-8 sm:h-8 rounded-xl sm:rounded-lg inline-flex items-center justify-center text-slate-500 hover:bg-slate-200 hover:text-slate-900 shrink-0"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {footer ? (
          <>
            <div className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto space-y-4">
              {children}
            </div>
            <div className="px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2 flex-wrap shrink-0">
              {footer}
            </div>
          </>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

/* 1. DETAIL MODAL */
export function DetailModal({
  booking,
  bookings,
  rooms,
  role,
  onClose,
  onOpenDetail,
  onEdit,
  onDelete,
  onApprove,
  onOpenReject,
}: {
  booking: Booking;
  bookings: Booking[];
  rooms: Room[];
  role: Role;
  onClose: () => void;
  onOpenDetail: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onApprove: (id: string) => void;
  onOpenReject: (id: string) => void;
}) {
  const room = rooms.find((r) => r.title === booking.Room);
  const seriesItems = booking.SeriesID
    ? bookings
        .filter((x) => x.SeriesID === booking.SeriesID)
        .sort((a, b) => a.Date.localeCompare(b.Date))
    : [];
  const seriesTotalHrs = seriesItems.reduce(
    (s, x) => s + Number(x.Hours || 0),
    0
  );
  const facs = room ? parseFacilityTags(room.desc) : [];
  const showRoomPic = role === 'pic' || role === 'admin';
  const recLabel = booking.Recurrence === 'Once' ? 'Sekali' : booking.Recurrence;

  const canApprove = role === 'pic' || role === 'admin';
  const canModify = canApprove || booking.IsMine === 'Yes';

  return (
    <ModalShell
      onClose={onClose}
      title={
        <>
          <span className="font-mono text-sm">{booking.ID}</span>
          <span className="text-slate-300">·</span>
          <ApprovalLabel status={booking.ApprovalStatus} />
          <span className="text-slate-300">·</span>
          <span className="text-xs font-medium text-slate-600">
            {recLabel}
            {booking.SeriesID ? ` (${booking.SeriesID})` : ''}
          </span>
        </>
      }
      footer={
        <>
          <div className="flex items-center gap-2">
            {canModify && (
              <button
                type="button"
                onClick={() => onDelete(booking.ID)}
                className="min-h-[42px] sm:min-h-0 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-xl btn-3d border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                Padam
              </button>
            )}
            {canApprove && (
              <button
                type="button"
                onClick={() => onEdit(booking.ID)}
                className="min-h-[42px] sm:min-h-0 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-xl btn-3d text-xs font-semibold text-slate-800"
              >
                Edit
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] sm:min-h-0 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-xl btn-3d text-xs font-semibold text-slate-700"
            >
              Tutup
            </button>
            {canApprove ? (
              <>
                {booking.ApprovalStatus !== 'Ditolak' && (
                  <button
                    type="button"
                    onClick={() => onOpenReject(booking.ID)}
                    className="min-h-[42px] sm:min-h-0 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 slot-3d"
                  >
                    Tolak
                  </button>
                )}
                {booking.ApprovalStatus !== 'Disahkan' && (
                  <button
                    type="button"
                    onClick={() => onApprove(booking.ID)}
                    className="min-h-[42px] sm:min-h-0 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-xl btn-3d-emerald text-xs font-semibold"
                  >
                    Sahkan
                  </button>
                )}
              </>
            ) : (
              booking.IsMine === 'Yes' && (
                <button
                  type="button"
                  onClick={() => onEdit(booking.ID)}
                  className="min-h-[42px] sm:min-h-0 px-3.5 sm:px-3 py-2 sm:py-1.5 rounded-xl btn-3d-blue text-xs font-semibold"
                >
                  Edit
                </button>
              )
            )}
          </div>
        </>
      }
    >
      <div className="card-3d-subtle rounded-2xl overflow-hidden">
        <div className="px-3.5 py-2 bg-slate-100/80 border-b border-slate-200 text-xs font-bold text-[#0f2942]">
          Maklumat Pemohon
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 text-sm">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Nama Pemohon</div>
            <div className="font-semibold text-slate-900">{booking.PIC || '—'}</div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Kategori</div>
            <div className="font-semibold text-slate-900">
              {booking.IsMine === 'Yes' ? 'Tempahan Saya' : 'Pengguna Lain'}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">
              Unit / Bahagian / Fakulti
            </div>
            <div className="font-medium text-slate-800">{booking.Unit || '—'}</div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">
              No. Telefon / Samb.
            </div>
            <div className="font-mono text-xs font-medium text-slate-800 mt-0.5">
              {booking.Phone || '—'}
            </div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-[11px] font-medium text-slate-500">E-mel Pemohon</div>
            <div className="font-medium text-slate-800 break-all">
              {booking.Email || '—'}
            </div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-[11px] font-medium text-slate-500">Tujuan Tempahan</div>
            <div className="font-semibold text-slate-900">{booking.Purpose || '—'}</div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-[11px] font-medium text-slate-500">Catatan Tambahan</div>
            <div className="text-slate-700">{booking.Notes || '—'}</div>
          </div>
        </div>
        {booking.ApprovalStatus === 'Ditolak' && (
          <div className="mx-3.5 mb-3.5 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800">
            Sebab Penolakan: {booking.RejectReason || 'Tiada sebab dinyatakan.'}
          </div>
        )}
      </div>

      <div className="card-3d-subtle rounded-2xl overflow-hidden">
        <div className="px-3.5 py-2 bg-slate-100/80 border-b border-slate-200 text-xs font-bold text-[#0f2942]">
          Maklumat Bilik &amp; Jadual
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 text-sm">
          <div className="sm:col-span-2">
            <div className="text-[11px] font-medium text-slate-500">Bilik</div>
            <div className="font-semibold text-slate-900">
              {room && (
                <span className="font-mono text-xs text-slate-600 mr-1.5">
                  {room.code}
                </span>
              )}
              {booking.Room}
              {room && room.driveTitle !== room.title && (
                <span className="text-xs font-normal text-slate-500 ml-1.5">
                  (Drive: {room.driveTitle})
                </span>
              )}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Nama Penuh</div>
            <div className="text-slate-800">{room?.fullName || '—'}</div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">MainBlock</div>
            <div className="font-medium text-slate-800">{booking.MainBlock}</div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Tarikh &amp; Hari</div>
            <div className="font-medium text-slate-900">{formatDateMY(booking.Date)}</div>
          </div>
          <div>
            <div className="text-[11px] font-medium text-slate-500">Masa &amp; Tempoh</div>
            <div className="font-mono text-xs font-semibold text-slate-900 mt-0.5 tabular-nums">
              {booking.StartTime} – {booking.EndTime} ({fmtHours(booking.Hours)} jam)
            </div>
          </div>
          <div className="sm:col-span-2">
            <div className="text-[11px] font-medium text-slate-500">
              Kapasiti &amp; Kemudahan
            </div>
            <div className="text-xs text-slate-700 mt-0.5">
              {facs.length > 0
                ? facs.map((f) => f.text).join(' · ')
                : 'Belum dilengkapi'}
            </div>
          </div>
          {showRoomPic && (
            <div className="sm:col-span-2">
              <div className="text-[11px] font-medium text-slate-500">
                PIC Bilik Seliaan
              </div>
              <div className="text-xs font-medium text-slate-800 mt-0.5">
                {room?.pic || '—'}
              </div>
            </div>
          )}
        </div>
      </div>

      {seriesItems.length >= 2 && (
        <div className="card-3d-subtle rounded-2xl overflow-hidden">
          <div className="px-3.5 py-2 bg-slate-100/80 border-b border-slate-200 text-xs font-bold text-[#0f2942] flex justify-between">
            <span>
              Siri Berulang ({booking.SeriesID} · {seriesItems.length} sesi)
            </span>
            <span className="font-mono tabular-nums">
              Jumlah: {fmtHours(seriesTotalHrs)} jam
            </span>
          </div>
          <div className="p-3 flex flex-wrap gap-1.5">
            {seriesItems.map((s) =>
              s.ID === booking.ID ? (
                <span
                  key={s.ID}
                  className="px-2.5 py-1 rounded-lg bg-[#0f2942] text-white text-xs font-mono font-semibold"
                >
                  {s.ID} · {formatDateShort(s.Date)}
                </span>
              ) : (
                <button
                  key={s.ID}
                  type="button"
                  onClick={() => onOpenDetail(s.ID)}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-mono font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700"
                >
                  {s.ID} · {formatDateShort(s.Date)}
                </button>
              )
            )}
          </div>
        </div>
      )}
    </ModalShell>
  );
}

/* 2. BOOKING FORM MODAL (Daily & Weekly) */
export function BookingModal({
  editBooking,
  prefill,
  rooms,
  bookings,
  role,
  defaultStaffName,
  currentUserEmail,
  onClose,
  onSaveEdit,
  onSaveNewSeries,
  onRequestDelete,
  onToast,
  submitting = false,
}: {
  editBooking: Booking | null;
  prefill: BookingModalPrefill;
  rooms: Room[];
  bookings: Booking[];
  role: Role;
  defaultStaffName: string;
  currentUserEmail: string;
  onClose: () => void;
  onSaveEdit: (updated: Booking) => void;
  onSaveNewSeries: (
    dates: string[],
    payload: Omit<Booking, 'ID' | 'Date' | 'SeriesID' | 'ApprovalStatus' | 'RejectReason'>,
    mode: 'Once' | 'Daily' | 'Weekly',
    skippedCount: number,
    skipConflicts: boolean
  ) => void;
  onRequestDelete: (id: string) => void;
  onToast: (msg: string, type?: 'info' | 'success' | 'warn' | 'error') => void;
  submitting?: boolean;
}) {
  const isEdit = Boolean(editBooking);
  const initialDate = editBooking?.Date || prefill.date || DEFAULT_DATE;

  const [recurrence, setRecurrence] = useState<'Daily' | 'Weekly'>(
    prefill.mode === 'Weekly' ? 'Weekly' : 'Daily'
  );
  const [roomTitle, setRoomTitle] = useState(
    editBooking?.Room || prefill.room || rooms[0]?.title || ''
  );
  const [startTime, setStartTime] = useState(
    editBooking?.StartTime || prefill.start || '08:00'
  );
  const [endTime, setEndTime] = useState(
    editBooking?.EndTime || prefill.end || '09:00'
  );
  const [date, setDate] = useState(initialDate);
  const [endDate, setEndDate] = useState(addDaysYMD(initialDate, 27));
  const [dailyCount, setDailyCount] = useState(1);
  const [skipWeekends, setSkipWeekends] = useState(true);
  const [weeklyDays, setWeeklyDays] = useState<number[]>([getDow(initialDate)]);
  const [skipConflicts, setSkipConflicts] = useState(false);

  const [purpose, setPurpose] = useState(editBooking?.Purpose || '');
  const applicantName = editBooking?.PIC || defaultStaffName;
  const applicantEmail = editBooking?.Email || currentUserEmail;

  const selectedRoom = rooms.find((r) => r.title === roomTitle) || null;
  const hours = calcHours(startTime, endTime);

  const seriesResult = useMemo(() => {
    const sDt = parseYMD(date);
    if (!sDt) return { dates: [] as string[], error: 'Sila pilih Tarikh Mula.' };
    if (isEdit) return { dates: [date], error: '' };

    if (recurrence === 'Daily') {
      const cnt = Math.min(100, Math.max(1, Number(dailyCount) || 1));
      if (cnt === 1) return { dates: [date], error: '' };
      const out: string[] = [];
      let off = 0;
      while (out.length < cnt && off < 400) {
        const d = addDaysYMD(date, off);
        if (!skipWeekends || (getDow(d) !== 0 && getDow(d) !== 6)) {
          out.push(d);
        }
        off++;
      }
      return { dates: out, error: '' };
    }

    const eDt = parseYMD(endDate);
    if (!eDt || eDt < sDt) {
      return { dates: [], error: 'Tarikh Akhir mesti sama atau selepas Tarikh Mula.' };
    }
    if (!weeklyDays.length) {
      return { dates: [], error: 'Pilih sekurang-kurangnya satu hari berulang.' };
    }
    const out: string[] = [];
    const cur = new Date(sDt.getFullYear(), sDt.getMonth(), sDt.getDate(), 12, 0, 0);
    let guard = 0;
    while (cur <= eDt && guard < 1500 && out.length < MAX_WEEKLY_SESSIONS) {
      if (weeklyDays.includes(cur.getDay())) {
        out.push(formatYMD(cur));
      }
      cur.setDate(cur.getDate() + 1);
      guard++;
    }
    return { dates: out, error: '' };
  }, [isEdit, recurrence, date, endDate, dailyCount, skipWeekends, weeklyDays]);

  const previewItems = useMemo(
    () =>
      seriesResult.dates.map((d) => ({
        date: d,
        conflict:
          selectedRoom && hours > 0
            ? findConflict(
                bookings,
                d,
                selectedRoom.title,
                startTime,
                endTime,
                editBooking?.ID
              )
            : null,
      })),
    [seriesResult.dates, selectedRoom, hours, bookings, startTime, endTime, editBooking?.ID]
  );

  const conflicts = previewItems.filter((x) => x.conflict);
  const valids = previewItems.filter((x) => !x.conflict);

  const canSubmit = useMemo(() => {
    if (!isEdit && selectedRoom?.status === 'Penyelenggaraan') return false;
    if (hours <= 0) return false;
    if (seriesResult.error || previewItems.length === 0) return false;
    if (conflicts.length > 0 && !skipConflicts) return false;
    if (conflicts.length > 0 && skipConflicts && valids.length === 0) return false;
    return true;
  }, [isEdit, selectedRoom, hours, seriesResult.error, previewItems.length, conflicts.length, skipConflicts, valids.length]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedRoom || hours <= 0 || !purpose.trim()) {
      onToast('Sila lengkapkan bilik, masa dan tujuan tempahan.', 'error');
      return;
    }

    if (editBooking) {
      if (
        findConflict(
          bookings,
          date,
          selectedRoom.title,
          startTime,
          endTime,
          editBooking.ID
        )
      ) {
        onToast('Masa bertindih dengan tempahan sedia ada.', 'error');
        return;
      }
      onSaveEdit({
        ...editBooking,
        Date: date,
        Room: selectedRoom.title,
        MainBlock: selectedRoom.mainBlock,
        StartTime: startTime,
        EndTime: endTime,
        Hours: hours,
        Purpose: purpose.trim(),
      });
      return;
    }

    if (!canSubmit) {
      onToast('Sila selesaikan pertindihan masa terlebih dahulu.', 'error');
      return;
    }

    const validDates = valids.map((v) => v.date);
    const mode: 'Once' | 'Daily' | 'Weekly' =
      recurrence === 'Weekly' || validDates.length > 1 ? recurrence : 'Once';

    onSaveNewSeries(
      validDates,
      {
        Room: selectedRoom.title,
        MainBlock: selectedRoom.mainBlock,
        StartTime: startTime,
        EndTime: endTime,
        Hours: hours,
        Purpose: purpose.trim(),
        PIC: applicantName,
        Unit: '',
        Phone: '',
        Email: applicantEmail,
        Notes: '',
        IsMine: 'Yes',
        Recurrence: mode,
      },
      mode,
      conflicts.length,
      skipConflicts
    );
  };

  const toggleDow = (dow: number) => {
    setWeeklyDays((prev) => {
      if (prev.includes(dow)) {
        if (prev.length === 1) {
          onToast('Minimum 1 hari mesti dipilih.', 'warn');
          return prev;
        }
        return prev.filter((d) => d !== dow);
      }
      return [...prev, dow];
    });
  };

  const dayLabel = weeklyDays
    .slice()
    .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
    .map((d) => DAY_NAMES[d])
    .join(', ');

  return (
    <ModalShell
      onClose={onClose}
      title={
        isEdit
          ? `Edit Tempahan (${editBooking?.ID})`
          : `Tempahan Baharu (${nextId('B', bookings.map((b) => b.ID))})`
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto space-y-4">
          {!isEdit && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Jenis Tempahan
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex p-1 inset-3d rounded-xl">
                  <button
                    type="button"
                    onClick={() => setRecurrence('Daily')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      recurrence === 'Daily'
                        ? 'btn-3d-blue'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sekali / Daily
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRecurrence('Weekly');
                      if (weeklyDays.length === 0) setWeeklyDays([getDow(date)]);
                    }}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      recurrence === 'Weekly'
                        ? 'btn-3d-violet'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Weekly
                  </button>
                </div>
                <span className="text-xs text-slate-500">
                  {recurrence === 'Weekly'
                    ? 'Slot hari & waktu berulang mengikut julat tarikh.'
                    : 'Tempahan 1 hari atau beberapa hari berturut-turut.'}
                </span>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Bilik *
            </label>
            <select
              value={roomTitle}
              onChange={(e) => setRoomTitle(e.target.value)}
              className="w-full h-11 sm:h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
              required
            >
              {BLOCK_ORDER.map((blk) => (
                <optgroup key={blk} label={blk}>
                  {rooms
                    .filter((r) => r.mainBlock === blk)
                    .map((r) => (
                      <option key={r.code} value={r.title}>
                        [{r.code}] {r.title}
                        {r.driveTitle !== r.title ? ` / ${r.driveTitle}` : ''}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
            {selectedRoom && (
              <div
                className={`mt-2 px-3 py-2 rounded-lg text-xs font-medium border ${
                  selectedRoom.status === 'Penyelenggaraan'
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-blue-50 border-blue-200 text-blue-900'
                }`}
              >
                {selectedRoom.status === 'Penyelenggaraan'
                  ? `AMARAN: [${selectedRoom.code}] ${selectedRoom.title} berstatus PENYELENGGARAAN${
                      selectedRoom.maintNote ? ` (${selectedRoom.maintNote})` : ''
                    }.`
                  : `[${selectedRoom.code}] ${selectedRoom.mainBlock}${
                      selectedRoom.desc ? ` · ${selectedRoom.desc}` : ''
                    }${role !== 'staf' ? ` · PIC: ${shortPicLabel(selectedRoom.pic)}` : ''}`}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-600">
                Slot Masa (1 Jam)
              </label>
              <span className="text-[11px] text-slate-500">
                Klik slot untuk pilih pantas
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 sm:gap-1.5">
              {SLOTS_1H.map((sl) => {
                const isSel = isOverlap(sl.start, sl.end, startTime, endTime);
                let hitBooking: Booking | null = null;
                if (selectedRoom) {
                  for (const d of seriesResult.dates) {
                    const found = findConflict(
                      bookings,
                      d,
                      selectedRoom.title,
                      sl.start,
                      sl.end,
                      editBooking?.ID
                    );
                    if (found) {
                      hitBooking = found;
                      break;
                    }
                  }
                }
                return (
                  <button
                    key={sl.start}
                    type="button"
                    onClick={() => {
                      setStartTime(sl.start);
                      setEndTime(sl.end);
                    }}
                    className={`min-h-[54px] sm:min-h-[44px] rounded-xl py-1.5 px-1.5 text-center text-[11px] font-mono font-semibold border slot-3d ${
                      isSel
                        ? 'btn-3d-blue'
                        : hitBooking
                          ? 'bg-rose-50 border-rose-300 text-rose-800'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    {sl.label}
                    <span className="block font-sans text-[10px] font-medium truncate opacity-95 mt-0.5">
                      {hitBooking ? hitBooking.PIC || 'Ditempah' : 'Kosong'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Masa Mula
              </label>
              <select
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-sm font-mono"
              >
                {TIME_START_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Masa Tamat
              </label>
              <select
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-sm font-mono"
              >
                {TIME_END_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tempoh Auto
              </label>
              <div className="h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-200 bg-slate-50 px-3 flex items-center text-sm font-mono font-bold text-[#0f2942] tabular-nums">
                {hours > 0 ? `${fmtHours(hours)} jam` : 'Tidak sah'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tarikh Mula
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-sm font-mono shadow-inner"
                required
              />
            </div>
            {!isEdit && recurrence === 'Weekly' && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Tarikh Akhir
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-sm font-mono shadow-inner"
                />
              </div>
            )}
          </div>

          {!isEdit && recurrence === 'Daily' && (
            <div className="rounded-2xl card-3d-subtle p-3.5 space-y-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-36">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Bil. Hari (1–100)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={dailyCount}
                    onChange={(e) => setDailyCount(Number(e.target.value))}
                    className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-sm font-mono shadow-inner"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[1, 2, 3, 5, 7, 14].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setDailyCount(n)}
                      className="min-h-[40px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 rounded-lg sm:rounded-md border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-800 hover:bg-blue-100"
                    >
                      {n} Hari
                    </button>
                  ))}
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipWeekends}
                  onChange={(e) => setSkipWeekends(e.target.checked)}
                  className="w-4 h-4 accent-blue-600"
                />
                Kecualikan hujung minggu (Sabtu &amp; Ahad)
              </label>
            </div>
          )}

          {!isEdit && recurrence === 'Weekly' && (
            <div className="rounded-2xl card-3d-subtle border-violet-200/90 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-600 mr-1">
                  Pintas Tarikh Akhir:
                </span>
                {[
                  { d: 13, lbl: '+2 Mgg' },
                  { d: 27, lbl: '+4 Mgg' },
                  { d: 55, lbl: '+8 Mgg' },
                  { d: 83, lbl: '+12 Mgg' },
                  { d: 97, lbl: '+14 Mgg' },
                ].map((p) => (
                  <button
                    key={p.d}
                    type="button"
                    onClick={() => setEndDate(addDaysYMD(date || DEFAULT_DATE, p.d))}
                      className="min-h-[42px] sm:min-h-0 px-3 py-1.5 rounded-lg border border-violet-200 bg-white text-xs font-semibold text-violet-800 hover:bg-violet-100"
                  >
                    {p.lbl}
                  </button>
                ))}
              </div>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold text-slate-600">
                    Hari Berulang
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setWeeklyDays([getDow(date || DEFAULT_DATE)])}
                      className="min-h-[36px] sm:min-h-0 px-2.5 py-1 rounded-lg sm:rounded border border-slate-300 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Ikut Tarikh Mula
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeeklyDays([1, 2, 3, 4, 5])}
                      className="min-h-[36px] sm:min-h-0 px-2.5 py-1 rounded-lg sm:rounded border border-slate-300 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Isn–Jum
                    </button>
                    <button
                      type="button"
                      onClick={() => setWeeklyDays([1, 2, 3, 4, 5, 6, 0])}
                      className="min-h-[36px] sm:min-h-0 px-2.5 py-1 rounded-lg sm:rounded border border-slate-300 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Semua Hari
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-1 sm:flex sm:flex-wrap sm:gap-1.5">
                  {[
                    { dow: 1, lbl: 'Isn' },
                    { dow: 2, lbl: 'Sel' },
                    { dow: 3, lbl: 'Rab' },
                    { dow: 4, lbl: 'Kha' },
                    { dow: 5, lbl: 'Jum' },
                    { dow: 6, lbl: 'Sab' },
                    { dow: 0, lbl: 'Aha' },
                  ].map((item) => {
                    const active = weeklyDays.includes(item.dow);
                    return (
                      <button
                        key={item.dow}
                        type="button"
                        onClick={() => toggleDow(item.dow)}
                        className={`min-h-[42px] sm:min-h-0 px-1.5 sm:px-3 py-1.5 rounded-xl sm:rounded-lg border text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-violet-700 border-violet-700 text-white'
                            : 'bg-white border-slate-300 text-slate-700 hover:border-violet-400'
                        }`}
                      >
                        {item.lbl}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="px-3 py-2 rounded-lg bg-violet-100/70 text-xs font-semibold text-violet-950">
                {seriesResult.error ||
                  `${roomTitle} · ${dayLabel} · ${startTime}–${endTime} · ${previewItems.length} sesi (${fmtHours(
                    previewItems.length * hours
                  )} jam)`}
              </div>
            </div>
          )}

          {!isEdit && (recurrence === 'Weekly' || previewItems.length > 1) && (
            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={skipConflicts}
                  onChange={(e) => setSkipConflicts(e.target.checked)}
                  className="w-4 h-4 accent-blue-600"
                />
                Langkau tarikh yang bertindih secara automatik
              </label>
              <div className="text-xs font-semibold text-[#0f2942]">
                Pratonton Siri: {previewItems.length} sesi ({valids.length} tersedia ·{' '}
                {conflicts.length} bertindih)
              </div>
              <div className="max-h-36 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100 bg-white">
                {previewItems.map((it) => (
                  <div
                    key={it.date}
                    className={`px-3 py-1.5 flex items-center justify-between text-xs ${
                      it.conflict ? 'bg-rose-50/70' : ''
                    }`}
                  >
                    <span className="font-medium text-slate-800">
                      {formatDateShort(it.date)}
                    </span>
                    <span
                      className={`font-semibold ${
                        it.conflict ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {it.conflict
                        ? `Bertindih · ${it.conflict.PIC || it.conflict.ID}`
                        : 'Tersedia'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Conflict banner */}
          <div
            className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
              !isEdit && selectedRoom?.status === 'Penyelenggaraan'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : hours <= 0 || seriesResult.error || previewItems.length === 0
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : conflicts.length > 0 && (!skipConflicts || valids.length === 0)
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : conflicts.length > 0 && skipConflicts
                      ? 'bg-blue-50 border-blue-200 text-blue-800'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {!isEdit && selectedRoom?.status === 'Penyelenggaraan'
              ? 'Bilik sedang dalam penyelenggaraan.'
              : hours <= 0
                ? 'Masa tamat mesti selepas masa mula.'
                : seriesResult.error || previewItems.length === 0
                  ? seriesResult.error || 'Tiada tarikh dijana.'
                  : conflicts.length > 0 && !skipConflicts
                    ? `${conflicts.length} tarikh bertindih (cth: ${conflicts[0].date} — ditempah oleh ${conflicts[0].conflict?.PIC || conflicts[0].conflict?.ID}).`
                    : conflicts.length > 0 && skipConflicts && valids.length === 0
                      ? 'Semua tarikh bertindih.'
                      : conflicts.length > 0 && skipConflicts
                        ? `${valids.length} sesi tersedia akan disimpan (${conflicts.length} dilangkau).`
                        : `Sedia disimpan: ${valids.length} sesi (${fmtHours(
                            valids.length * hours
                          )} jam).`}
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tujuan Tempahan *
              </label>
              <input
                type="text"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="cth: Kuliah Fizik / Bengkel / Mesyuarat Unit"
                className="w-full h-12 sm:h-10 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-sm shadow-inner"
                required
              />
            </div>
            <div className="px-3 py-2.5 rounded-xl card-3d-subtle flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 text-xs">
              <span className="text-slate-500 font-medium shrink-0">
                Pemohon (Google UM)
              </span>
              <span className="font-semibold text-[#0f2942] sm:text-right break-words sm:truncate">
                {applicantName}
                {applicantEmail ? (
                  <span className="font-normal text-slate-500 ml-1">
                    · {applicantEmail}
                  </span>
                ) : null}
              </span>
            </div>
            {editBooking?.SeriesID && (
              <div className="text-xs text-slate-500">
                Sebahagian daripada siri {editBooking.Recurrence} ({editBooking.SeriesID}).
              </div>
            )}
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2 shrink-0">
          <div>
            {editBooking && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => onRequestDelete(editBooking.ID)}
                className="min-h-[44px] sm:min-h-0 px-3 py-2 sm:py-1.5 rounded-xl btn-3d border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
              >
                Padam
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl btn-3d text-xs font-semibold text-slate-700 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!canSubmit || submitting}
              className={`min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl text-xs font-semibold disabled:opacity-50 disabled:cursor-not-allowed ${
                !isEdit && recurrence === 'Weekly'
                  ? 'btn-3d-violet'
                  : 'btn-3d-blue'
              }`}
            >
              {submitting
                ? 'Menyimpan...'
                : isEdit
                  ? 'Kemaskini Tempahan'
                  : recurrence === 'Weekly'
                    ? 'Simpan Weekly'
                    : 'Simpan Tempahan'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}

/* 3. DELETE CONFIRM MODAL */
export function DeleteModal({
  booking,
  seriesCount,
  onClose,
  onDeleteSingle,
  onDeleteSeries,
  submitting = false,
}: {
  booking: Booking;
  seriesCount: number;
  onClose: () => void;
  onDeleteSingle: (id: string) => void;
  onDeleteSeries: (seriesId: string) => void;
  submitting?: boolean;
}) {
  return (
    <ModalShell
      size="sm"
      title="Sahkan Pemadaman"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="min-h-[44px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 rounded-xl btn-3d text-xs font-semibold text-slate-700 disabled:opacity-50"
          >
            Batal
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => onDeleteSingle(booking.ID)}
              className="min-h-[44px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 rounded-xl btn-3d border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            >
              {submitting ? 'Memadam...' : 'Sesi Ini'}
            </button>
            {seriesCount >= 2 && booking.SeriesID && (
              <button
                type="button"
                disabled={submitting}
                onClick={() => onDeleteSeries(booking.SeriesID)}
                className="min-h-[44px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 slot-3d disabled:opacity-50"
              >
                Padam {seriesCount} Sesi
              </button>
            )}
          </div>
        </>
      }
    >
      <p className="text-sm text-slate-700 leading-relaxed">
        Padam tempahan <strong>{booking.ID}</strong> ({booking.Room}, {booking.Date})?
        {seriesCount >= 2 && (
          <span>
            {' '}
            Ini adalah sebahagian daripada siri{' '}
            <strong className="font-mono">{booking.SeriesID}</strong> ({seriesCount}{' '}
            sesi).
          </span>
        )}
      </p>
    </ModalShell>
  );
}

/* 4. REJECT MODAL */
export function RejectModal({
  booking,
  onClose,
  onConfirmReject,
  submitting = false,
}: {
  booking: Booking;
  onClose: () => void;
  onConfirmReject: (id: string, reason: string) => void;
  submitting?: boolean;
}) {
  const [reason, setReason] = useState(booking.RejectReason || '');
  return (
    <ModalShell size="sm" title="Tolak Tempahan" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onConfirmReject(booking.ID, reason.trim());
        }}
        className="flex flex-col flex-1 min-h-0 overflow-hidden"
      >
        <div className="p-4 sm:p-5 flex-1 min-h-0 overflow-y-auto space-y-3">
          <div className="text-sm font-semibold text-slate-800">
            {booking.ID} · {booking.Room} ({booking.Date}, {booking.StartTime}–
            {booking.EndTime}) — {booking.Purpose}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Sebab Penolakan (Pilihan)
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="cth: Bilik sedang dibaik pulih / bertindih dengan acara rasmi..."
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm resize-y"
            />
          </div>
        </div>
        <div className="px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl btn-3d text-xs font-semibold text-slate-700 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 slot-3d disabled:opacity-50"
          >
            {submitting ? 'Menolak...' : 'Sahkan Penolakan'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* 5. ROOM EDIT MODAL (with structured pax + facility chips!) */
export function RoomEditModal({
  room,
  canEditPic,
  onClose,
  onSave,
  submitting = false,
}: {
  room: Room;
  canEditPic: boolean;
  onClose: () => void;
  onSave: (title: string, override: RoomOverride) => void;
  submitting?: boolean;
}) {
  const [mainBlock, setMainBlock] = useState<MainBlock>(room.mainBlock);
  const [fullName, setFullName] = useState(room.fullName);
  const [pic, setPic] = useState(room.pic);
  const [pax, setPax] = useState(() => {
    const p = extractCapacityPax(room.desc);
    return p !== null ? String(p) : '';
  });
  const [desc, setDesc] = useState(room.desc);
  const [status, setStatus] = useState<RoomStatus>(room.status);
  const [maintNote, setMaintNote] = useState(room.maintNote);

  useEffect(() => {
    setMainBlock(room.mainBlock);
    setFullName(room.fullName);
    setPic(room.pic);
    const p = extractCapacityPax(room.desc);
    setPax(p !== null ? String(p) : '');
    setDesc(room.desc);
    setStatus(room.status);
    setMaintNote(room.maintNote);
  }, [room]);

  const toggleFacility = (token: string) => {
    setDesc((prev) => {
      const escapeRx = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const cleanSep = (s: string) =>
        s
          .replace(/^[\s·,]+|[\s·,]+$/g, '')
          .replace(/(\s*·\s*){2,}/g, ' · ')
          .trim();

      const rx = new RegExp(`(^|[,·\\s]+)${escapeRx(token)}`, 'i');
      if (rx.test(prev)) {
        return cleanSep(prev.replace(rx, ''));
      }
      let next = prev;
      if (token === 'PROJECTOR') {
        next = cleanSep(next.replace(/(^|[,·\s]+)Tiada\s+Projektor/gi, ''));
      } else if (token === 'KOMPUTER') {
        next = cleanSep(next.replace(/(^|[,·\s]+)Tiada\s+Komputer/gi, ''));
      } else if (token === 'Tiada Projektor') {
        next = cleanSep(next.replace(/(^|[,·\s]+)PROJE[CK]TOR/gi, ''));
      } else if (token === 'Tiada Komputer') {
        next = cleanSep(next.replace(/(^|[,·\s]+)KOMPUTER/gi, ''));
      }
      return next ? `${next} · ${token}` : token;
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    let finalDesc = desc.trim();
    const cleanPax = pax.replace(/[^\d]/g, '');
    if (cleanPax) {
      if (/(\d+)\s*pax/i.test(finalDesc)) {
        finalDesc = finalDesc.replace(/(\d+)\s*pax/i, `${cleanPax} pax`);
      } else {
        finalDesc = finalDesc ? `${cleanPax} pax · ${finalDesc}` : `${cleanPax} pax`;
      }
    } else {
      finalDesc = finalDesc
        .replace(/(\d+)\s*pax/gi, '')
        .replace(/^[\s·,]+|[\s·,]+$/g, '')
        .replace(/(\s*·\s*){2,}/g, ' · ')
        .trim();
    }
    onSave(room.title, {
      mainBlock,
      fullName: fullName.trim(),
      pic: canEditPic ? pic : room.pic,
      desc: finalDesc,
      status,
      maintNote: maintNote.trim(),
    });
  };

  return (
    <ModalShell size="sm" title={`Edit [${room.code}] ${room.title}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="p-5 flex-1 min-h-0 overflow-y-auto space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              MainBlock
            </label>
            <select
              value={mainBlock}
              onChange={(e) => setMainBlock(e.target.value as MainBlock)}
              className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-sm"
            >
              {BLOCK_ORDER.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nama Penuh Bilik
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-sm shadow-inner"
            />
          </div>
          {canEditPic && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Penjaga Bilik (PIC)
              </label>
              <select
                value={pic}
                onChange={(e) => setPic(e.target.value)}
                className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-sm"
              >
                {ALL_PICS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Kapasiti (pax)
            </label>
            <input
              type="number"
              min={1}
              max={2000}
              value={pax}
              onChange={(e) => setPax(e.target.value)}
              placeholder="cth: 40"
              className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-sm font-mono shadow-inner"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Pilih Kemudahan (Pintas)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {FACILITY_OPTIONS.map((fac) => {
                const active = desc.toLowerCase().includes(fac.toLowerCase());
                return (
                  <button
                    key={fac}
                    type="button"
                    onClick={() => toggleFacility(fac)}
                    className={`min-h-[38px] sm:min-h-0 px-3 sm:px-2 py-1 rounded-lg sm:rounded-md border text-[11px] font-medium transition-colors ${
                      active
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {fac}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Keterangan Kapasiti &amp; Kemudahan
            </label>
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="cth: 55 pax · PROJECTOR · KOMPUTER"
              className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-sm shadow-inner"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Status Bilik
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as RoomStatus)}
              className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-sm"
            >
              <option value="Aktif">Aktif</option>
              <option value="Penyelenggaraan">Penyelenggaraan</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Nota Penyelenggaraan
            </label>
            <textarea
              rows={2}
              value={maintNote}
              onChange={(e) => setMaintNote(e.target.value)}
              placeholder="cth: Penyaman udara sedang diservis..."
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm resize-y"
            />
          </div>
        </div>
        <div className="px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-200 bg-slate-50 flex justify-end gap-2 shrink-0">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl btn-3d text-xs font-semibold text-slate-700 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl btn-3d-navy text-xs font-semibold disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* 6. RESET DEMO MODAL */
export function ResetModal({
  onClose,
  onConfirm,
  submitting = false,
}: {
  onClose: () => void;
  onConfirm: () => void;
  submitting?: boolean;
}) {
  return (
    <ModalShell
      size="sm"
      title="Reset Data Demo"
      onClose={onClose}
      footer={
        <>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl btn-3d text-xs font-semibold text-slate-700 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onConfirm}
            className="min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 slot-3d disabled:opacity-50"
          >
            {submitting ? 'Memulihkan...' : 'Ya, Reset Sekarang'}
          </button>
        </>
      }
    >
      <p className="text-sm text-slate-700 leading-relaxed">
        Tindakan ini akan memadam semua perubahan semasa dan mengembalikan{' '}
        <strong>5 tempahan demo asal (B001–B005)</strong>,{' '}
        <strong>55 bilik asal</strong>, serta <strong>tetapan lalai</strong>.
      </p>
    </ModalShell>
  );
}
