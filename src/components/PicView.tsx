import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Wrench } from 'lucide-react';
import {
  Booking,
  BookingModalPrefill,
  PicTab,
  Room,
} from '../types';
import { ALL_PICS, DAY_NAMES, DEFAULT_DATE } from '../data/masterData';
import {
  addDaysYMD,
  fmtHours,
  getDow,
  getWeekDates,
  parseFacilityTags,
  shortPicLabel,
} from '../utils/bookingUtils';
import {
  ApprovalLabel,
  DailyTimeline,
  RoomStatusLabel,
  WeeklyTimeline,
} from './ScheduleWidgets';

interface PicViewProps {
  activeTab: PicTab;
  rooms: Room[];
  bookings: Booking[];
  picSelected: string;
  setPicSelected: (pic: string) => void;
  onOpenDetail: (id: string) => void;
  onOpenRoomEdit: (roomTitle: string) => void;
  onQuickBook: (prefill: BookingModalPrefill) => void;
}

export function PicView({
  activeTab,
  rooms,
  bookings,
  picSelected,
  setPicSelected,
  onOpenDetail,
  onOpenRoomEdit,
  onQuickBook,
}: PicViewProps) {
  const [opsStatus, setOpsStatus] = useState('all');
  const [opsRecur, setOpsRecur] = useState('all');
  const [opsDate, setOpsDate] = useState('');
  const [opsSearch, setOpsSearch] = useState('');
  const [roomSearch, setRoomSearch] = useState('');
  const [schedDate, setSchedDate] = useState(DEFAULT_DATE);
  const [schedMode, setSchedMode] = useState<'Daily' | 'Weekly'>('Daily');

  const scopedRooms = useMemo(
    () => rooms.filter((r) => !picSelected || r.pic === picSelected),
    [rooms, picSelected]
  );

  const scopedRoomTitles = useMemo(
    () => new Set(scopedRooms.map((r) => r.title)),
    [scopedRooms]
  );

  const getPendingForPic = (picStr: string) => {
    const titles = new Set(
      rooms.filter((r) => !picStr || r.pic === picStr).map((r) => r.title)
    );
    return bookings.filter(
      (b) => b.ApprovalStatus === 'Menunggu' && titles.has(b.Room)
    ).length;
  };

  const scopedBookings = useMemo(
    () => bookings.filter((b) => scopedRoomTitles.has(b.Room)),
    [bookings, scopedRoomTitles]
  );

  const filteredOps = useMemo(() => {
    const q = opsSearch.trim().toLowerCase();
    return scopedBookings
      .filter((b) => {
        if (opsStatus !== 'all' && b.ApprovalStatus !== opsStatus) return false;
        if (opsRecur !== 'all' && b.Recurrence !== opsRecur) return false;
        if (opsDate && b.Date !== opsDate) return false;
        if (
          q &&
          ![b.ID, b.SeriesID, b.Room, b.Purpose, b.PIC, b.Unit, b.MainBlock]
            .join(' ')
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          (a.ApprovalStatus === 'Menunggu' ? -1 : 1) -
            (b.ApprovalStatus === 'Menunggu' ? -1 : 1) ||
          a.Date.localeCompare(b.Date)
      );
  }, [scopedBookings, opsStatus, opsRecur, opsDate, opsSearch]);

  const filteredPicRooms = useMemo(() => {
    const q = roomSearch.trim().toLowerCase();
    return scopedRooms.filter(
      (r) =>
        !q ||
        [r.code, r.title, r.driveTitle, r.mainBlock, r.desc]
          .join(' ')
          .toLowerCase()
          .includes(q)
    );
  }, [scopedRooms, roomSearch]);

  const weekDates = useMemo(() => getWeekDates(schedDate), [schedDate]);
  const totalHrs = scopedBookings
    .filter((b) => b.ApprovalStatus !== 'Ditolak')
    .reduce((s, b) => s + Number(b.Hours || 0), 0);

  return (
    <div className="space-y-4">
      {/* Horizontal scrolling PIC chips on mobile */}
      <div className="card-3d rounded-2xl p-3.5 sm:p-4 no-print">
        <div className="text-xs font-semibold text-slate-500 mb-2">
          Profil Penjaga Bilik
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5 md:flex-wrap">
          <button
            type="button"
            onClick={() => setPicSelected('')}
            className={`shrink-0 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              !picSelected
                ? 'btn-3d-emerald'
                : 'btn-3d text-slate-700'
            }`}
          >
            Semua ({rooms.length})
            {getPendingForPic('') > 0 && (
              <span className="ml-1.5 font-mono tabular-nums">
                · {getPendingForPic('')} tunggu
              </span>
            )}
          </button>
          {ALL_PICS.map((p) => {
            const pend = getPendingForPic(p);
            const cnt = rooms.filter((r) => r.pic === p).length;
            const active = picSelected === p;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setPicSelected(p)}
                title={p}
                className={`shrink-0 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'btn-3d-emerald'
                    : 'btn-3d text-slate-700'
                }`}
              >
                {shortPicLabel(p)} ({cnt})
                {pend > 0 && (
                  <span
                    className={`ml-1.5 font-mono tabular-nums ${
                      active ? 'text-emerald-100' : 'text-orange-700'
                    }`}
                  >
                    · {pend}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'ops' && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5 sm:gap-3">
            <div className="card-3d card-3d-hover rounded-2xl px-4 py-3">
              <div className="text-[11px] font-medium text-slate-500">Bilik Seliaan</div>
              <div className="text-2xl font-bold text-[#0f2942] mt-0.5 font-mono tabular-nums">
                {scopedRooms.length}
              </div>
            </div>
            <div className="card-3d card-3d-hover rounded-2xl px-4 py-3">
              <div className="text-[11px] font-medium text-slate-500">Menunggu</div>
              <div className="text-2xl font-bold text-amber-700 mt-0.5 font-mono tabular-nums">
                {scopedBookings.filter((b) => b.ApprovalStatus === 'Menunggu').length}
              </div>
            </div>
            <div className="card-3d card-3d-hover rounded-2xl px-4 py-3">
              <div className="text-[11px] font-medium text-slate-500">Disahkan</div>
              <div className="text-2xl font-bold text-emerald-700 mt-0.5 font-mono tabular-nums">
                {scopedBookings.filter((b) => b.ApprovalStatus === 'Disahkan').length}
              </div>
            </div>
            <div className="card-3d card-3d-hover rounded-2xl px-4 py-3">
              <div className="text-[11px] font-medium text-slate-500">Ditolak</div>
              <div className="text-2xl font-bold text-rose-700 mt-0.5 font-mono tabular-nums">
                {scopedBookings.filter((b) => b.ApprovalStatus === 'Ditolak').length}
              </div>
            </div>
            <div className="card-3d card-3d-hover rounded-2xl px-4 py-3 col-span-2 md:col-span-1">
              <div className="text-[11px] font-medium text-slate-500">Jumlah Jam</div>
              <div className="text-2xl font-bold text-[#0f2942] mt-0.5 font-mono tabular-nums">
                {fmtHours(totalHrs)}
              </div>
            </div>
          </div>

          <div className="card-3d rounded-2xl p-3 sm:p-4 no-print">
            <div className="grid grid-cols-2 lg:flex lg:flex-wrap items-end gap-2 sm:gap-3">
              <div className="col-span-2 lg:flex-1 lg:min-w-[200px]">
                <label className="hidden sm:block text-xs font-medium text-slate-600 mb-1">Carian</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={opsSearch}
                    onChange={(e) => setOpsSearch(e.target.value)}
                    placeholder="Cari nama pemohon, bilik, ID..."
                    className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-base md:text-sm text-slate-800 shadow-inner"
                  />
                </div>
              </div>
              <div className="md:min-w-[140px]">
                <label className="hidden sm:block text-xs font-medium text-slate-600 mb-1">Status</label>
                <select
                  value={opsStatus}
                  onChange={(e) => setOpsStatus(e.target.value)}
                  className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-sm text-slate-800"
                >
                  <option value="all">Semua Status</option>
                  <option value="Menunggu">Menunggu</option>
                  <option value="Disahkan">Disahkan</option>
                  <option value="Ditolak">Ditolak</option>
                </select>
              </div>
              <div className="md:min-w-[130px]">
                <label className="hidden sm:block text-xs font-medium text-slate-600 mb-1">Jenis</label>
                <select
                  value={opsRecur}
                  onChange={(e) => setOpsRecur(e.target.value)}
                  className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-sm text-slate-800"
                >
                  <option value="all">Semua Jenis</option>
                  <option value="Once">Sekali</option>
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                </select>
              </div>
              <div className="col-span-2 lg:col-span-1">
                <label className="hidden sm:block text-xs font-medium text-slate-600 mb-1">Tarikh</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={opsDate}
                    onChange={(e) => setOpsDate(e.target.value)}
                    className="flex-1 sm:flex-none h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-sm font-mono text-slate-800 shadow-inner"
                  />
                  <button
                    type="button"
                    onClick={() => setOpsDate('')}
                    className="h-11 md:h-9 px-3.5 rounded-xl md:rounded-lg btn-3d text-xs font-medium text-slate-700 shrink-0"
                  >
                    Semua
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>{filteredOps.length} tempahan bilik seliaan</span>
            <span className="text-emerald-700 font-medium no-print">Ketik untuk sahkan / tolak ›</span>
          </div>

          {/* Mobile Card Tap List */}
          <div className="space-y-2.5 md:hidden">
            {filteredOps.length > 0 ? (
              filteredOps.map((b) => (
                <button
                  key={b.ID}
                  type="button"
                  onClick={() => onOpenDetail(b.ID)}
                  className="w-full text-left card-3d card-3d-hover rounded-2xl p-3.5 active:scale-[0.99] transition-transform flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 text-[11px] text-slate-500">
                      <span className="font-mono font-semibold text-slate-700">{b.ID}</span>
                      <span>·</span>
                      <span className="font-mono tabular-nums">{b.Date}</span>
                      <span>·</span>
                      <ApprovalLabel status={b.ApprovalStatus} />
                    </div>
                    <div className="text-sm font-bold text-[#0f2942] truncate">
                      {b.Room} · {b.StartTime}–{b.EndTime}
                    </div>
                    <div className="text-xs text-slate-800 truncate">
                      <span className="font-semibold">{b.PIC}</span> — {b.Purpose}
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                </button>
              ))
            ) : (
              <div className="card-3d rounded-2xl py-10 text-center text-slate-500 text-sm">
                Tiada tempahan dalam skop ini.
              </div>
            )}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block card-3d rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600">
                    <th className="py-2.5 px-3">ID</th>
                    <th className="py-2.5 px-3">Tarikh</th>
                    <th className="py-2.5 px-3">Bilik</th>
                    <th className="py-2.5 px-3">Masa &amp; Jam</th>
                    <th className="py-2.5 px-3">Pemohon &amp; Tujuan</th>
                    <th className="py-2.5 px-3">Jenis / Siri</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOps.length > 0 ? (
                    filteredOps.map((b) => (
                      <tr
                        key={b.ID}
                        tabIndex={0}
                        onClick={() => onOpenDetail(b.ID)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onOpenDetail(b.ID);
                          }
                        }}
                        className="border-b border-slate-100 last:border-b-0 hover:bg-emerald-50/60 transition-colors cursor-pointer"
                      >
                        <td className="py-2.5 px-3 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                          {b.ID}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                            {b.Date}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {DAY_NAMES[getDow(b.Date)]}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{b.Room}</div>
                          <div className="text-[11px] text-slate-500">{b.MainBlock}</div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
                            {b.StartTime}–{b.EndTime}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            {fmtHours(b.Hours)} jam
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">{b.PIC}</div>
                          <div className="text-[11px] text-slate-500">
                            {b.Purpose}
                            {b.Unit ? ` · ${b.Unit}` : ''}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span
                            className={`text-xs font-medium ${
                              b.Recurrence === 'Weekly' ? 'text-violet-700' : 'text-slate-600'
                            }`}
                          >
                            {b.Recurrence === 'Once' ? 'Sekali' : b.Recurrence}
                          </span>
                          {b.SeriesID && (
                            <div className="font-mono text-[11px] text-slate-500">
                              {b.SeriesID}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <div className="flex items-center justify-between gap-2">
                            <ApprovalLabel status={b.ApprovalStatus} />
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-500">
                        Tiada tempahan dalam skop ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'rooms' && (
        <>
          <div className="card-3d rounded-2xl p-3.5 sm:p-4 no-print">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={roomSearch}
                onChange={(e) => setRoomSearch(e.target.value)}
                placeholder="Cari kod, nama bilik, kemudahan..."
                className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-800 shadow-inner"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {filteredPicRooms.map((r) => {
              const isMaint = r.status === 'Penyelenggaraan';
              const facs = parseFacilityTags(r.desc);
              return (
                <article
                  key={r.code}
                  className={`rounded-2xl p-4 flex flex-col gap-3 ${
                    isMaint
                      ? 'card-3d-maint'
                      : 'card-3d card-3d-hover'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-500">
                        <span className="font-mono font-semibold text-slate-600">{r.code}</span>
                        <span className="mx-1.5">·</span>
                        <span>{r.mainBlock}</span>
                      </div>
                      <h3 className="text-base font-bold text-[#0f2942] mt-0.5 truncate">
                        {r.title}
                      </h3>
                      <div className="text-xs text-slate-500 truncate">{r.fullName}</div>
                    </div>
                    <RoomStatusLabel status={r.status} />
                  </div>

                  {r.maintNote && (
                    <div className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                      Nota: {r.maintNote}
                    </div>
                  )}

                  {facs.length > 0 ? (
                    <div className="text-xs text-slate-600 flex flex-wrap gap-x-2">
                      {facs.map((f, i) => (
                        <span key={`${f.text}-${i}`}>
                          {i > 0 && <span className="text-slate-300 mr-2">·</span>}
                          {f.text}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-amber-700">
                      Kapasiti &amp; kemudahan belum diisi
                    </div>
                  )}

                  <div className="mt-auto pt-2 border-t border-slate-100 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenRoomEdit(r.title)}
                      className="flex-1 sm:flex-none min-h-[44px] sm:min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl btn-3d text-xs font-semibold text-slate-800"
                    >
                      <Wrench className="w-3.5 h-3.5 text-slate-500" />
                      {isMaint ? 'Aktifkan / Edit' : 'Selenggara / Edit'}
                    </button>
                    <button
                      type="button"
                      disabled={isMaint}
                      onClick={() =>
                        onQuickBook({
                          room: r.title,
                          date: DEFAULT_DATE,
                          start: '08:00',
                          end: '09:00',
                          mode: 'Daily',
                        })
                      }
                      className="min-h-[44px] sm:min-h-[40px] px-3.5 py-2 rounded-xl btn-3d text-xs font-semibold text-slate-700 disabled:opacity-50"
                    >
                      Sekat Slot
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {activeTab === 'sched' && (
        <>
          <div className="card-3d rounded-2xl p-3.5 sm:p-4 no-print">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Mod</label>
                <div className="inline-flex p-1 inset-3d rounded-xl h-11 md:h-9 items-center">
                  <button
                    type="button"
                    onClick={() => setSchedMode('Daily')}
                    className={`px-3 h-full rounded-lg md:rounded-md text-xs font-semibold transition-all ${
                      schedMode === 'Daily'
                        ? 'btn-3d text-slate-900'
                        : 'text-slate-600'
                    }`}
                  >
                    Daily (08–18)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSchedMode('Weekly')}
                    className={`px-3 h-full rounded-lg md:rounded-md text-xs font-semibold transition-all ${
                      schedMode === 'Weekly'
                        ? 'btn-3d text-slate-900'
                        : 'text-slate-600'
                    }`}
                  >
                    Weekly (Isn–Aha)
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tarikh</label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSchedDate(addDaysYMD(schedDate, -1))}
                    className="h-11 w-11 md:h-9 md:w-9 inline-flex items-center justify-center rounded-xl md:rounded-lg btn-3d"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <input
                    type="date"
                    value={schedDate}
                    onChange={(e) => setSchedDate(e.target.value)}
                    className="h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-mono shadow-inner"
                  />
                  <button
                    type="button"
                    onClick={() => setSchedDate(addDaysYMD(schedDate, 1))}
                    className="h-11 w-11 md:h-9 md:w-9 inline-flex items-center justify-center rounded-xl md:rounded-lg btn-3d"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {schedMode === 'Weekly' ? (
            <WeeklyTimeline
              rooms={scopedRooms}
              weekBookings={bookings.filter(
                (b) => weekDates.includes(b.Date) && b.ApprovalStatus !== 'Ditolak'
              )}
              weekDates={weekDates}
              activeDate={schedDate}
              onQuickBook={onQuickBook}
              onOpenDetail={onOpenDetail}
            />
          ) : (
            <DailyTimeline
              rooms={scopedRooms}
              dayBookings={bookings.filter(
                (b) => b.Date === schedDate && b.ApprovalStatus !== 'Ditolak'
              )}
              dateStr={schedDate}
              onQuickBook={onQuickBook}
              onOpenDetail={onOpenDetail}
            />
          )}
        </>
      )}
    </div>
  );
}
