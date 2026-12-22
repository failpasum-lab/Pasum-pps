import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Plus,
  Rows3,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Booking,
  BookingModalPrefill,
  Room,
  StafTab,
} from '../types';
import {
  BLOCK_ORDER,
  DAY_NAMES,
  DAY_SHORT,
  DEFAULT_DATE,
  MONTH_SHORT,
  SLOTS_1H,
} from '../data/masterData';
import {
  addDaysYMD,
  fmtHours,
  formatDateMY,
  formatDateShort,
  getDow,
  getWeekDates,
  isOverlap,
  parseFacilityTags,
  parseYMD,
  toMin,
} from '../utils/bookingUtils';
import { ApprovalLabel, DailyTimeline, WeeklyTimeline } from './ScheduleWidgets';

interface StafViewProps {
  activeTab: StafTab;
  rooms: Room[];
  bookings: Booking[];
  stafDate: string;
  setStafDate: (d: string) => void;
  stafMode: 'Daily' | 'Weekly';
  setStafMode: (m: 'Daily' | 'Weekly') => void;
  onQuickBook: (prefill: BookingModalPrefill) => void;
  onOpenDetail: (id: string) => void;
}

export function StafView({
  activeTab,
  rooms,
  bookings,
  stafDate,
  setStafDate,
  stafMode,
  setStafMode,
  onQuickBook,
  onOpenDetail,
}: StafViewProps) {
  const [stafView, setStafView] = useState<'cards' | 'timeline'>('cards');
  const [stafBlock, setStafBlock] = useState('');
  const [stafAvail, setStafAvail] = useState<'all' | 'booked' | 'free' | 'maint'>('all');
  const [stafSearch, setStafSearch] = useState('');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  // Tempahan Saya filters
  const [myStatus, setMyStatus] = useState('all');
  const [myRecur, setMyRecur] = useState('all');
  const [myBlock, setMyBlock] = useState('');
  const [myDate, setMyDate] = useState('');
  const [mySearch, setMySearch] = useState('');

  const weekDates = useMemo(() => getWeekDates(stafDate), [stafDate]);
  const dayBookings = useMemo(
    () => bookings.filter((b) => b.Date === stafDate && b.ApprovalStatus !== 'Ditolak'),
    [bookings, stafDate]
  );
  const weekBookings = useMemo(
    () =>
      bookings.filter(
        (b) => weekDates.includes(b.Date) && b.ApprovalStatus !== 'Ditolak'
      ),
    [bookings, weekDates]
  );

  const filteredRooms = useMemo(() => {
    const q = stafSearch.trim().toLowerCase();
    return rooms.filter((r) => {
      if (stafBlock && r.mainBlock !== stafBlock) return false;
      const hasBk = dayBookings.some((b) => b.Room === r.title);
      if (stafAvail === 'booked' && !hasBk) return false;
      if (stafAvail === 'free' && (hasBk || r.status === 'Penyelenggaraan')) return false;
      if (stafAvail === 'maint' && r.status !== 'Penyelenggaraan') return false;
      if (q) {
        const roomNames = dayBookings
          .filter((b) => b.Room === r.title)
          .map((b) => `${b.PIC} ${b.Purpose}`)
          .join(' ');
        if (
          ![r.code, r.title, r.driveTitle, r.fullName, r.driveFullName, r.mainBlock, r.desc, roomNames]
            .join(' ')
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [rooms, stafBlock, stafAvail, stafSearch, dayBookings]);

  const myAll = useMemo(
    () => bookings.filter((b) => b.IsMine === 'Yes'),
    [bookings]
  );

  const myFiltered = useMemo(() => {
    const q = mySearch.trim().toLowerCase();
    return myAll
      .filter((b) => {
        if (myStatus !== 'all' && b.ApprovalStatus !== myStatus) return false;
        if (myRecur !== 'all' && b.Recurrence !== myRecur) return false;
        if (myBlock && b.MainBlock !== myBlock) return false;
        if (myDate && b.Date !== myDate) return false;
        if (
          q &&
          ![b.ID, b.SeriesID, b.Room, b.MainBlock, b.Purpose, b.PIC, b.Unit, b.ApprovalStatus]
            .join(' ')
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.Date.localeCompare(b.Date) || a.StartTime.localeCompare(b.StartTime));
  }, [myAll, myStatus, myRecur, myBlock, myDate, mySearch]);

  if (activeTab === 'mine') {
    const activeHours = myAll
      .filter((b) => b.ApprovalStatus !== 'Ditolak')
      .reduce((s, b) => s + Number(b.Hours || 0), 0);

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="card-3d card-3d-hover rounded-2xl px-4 py-3">
            <div className="text-[11px] font-medium text-slate-500">Jumlah Tempahan</div>
            <div className="text-2xl font-bold text-[#0f2942] mt-0.5 font-mono tabular-nums">
              {myAll.length}
            </div>
          </div>
          <div className="card-3d card-3d-hover rounded-2xl px-4 py-3">
            <div className="text-[11px] font-medium text-slate-500">Menunggu</div>
            <div className="text-2xl font-bold text-amber-700 mt-0.5 font-mono tabular-nums">
              {myAll.filter((b) => b.ApprovalStatus === 'Menunggu').length}
            </div>
          </div>
          <div className="card-3d card-3d-hover rounded-2xl px-4 py-3">
            <div className="text-[11px] font-medium text-slate-500">Disahkan</div>
            <div className="text-2xl font-bold text-emerald-700 mt-0.5 font-mono tabular-nums">
              {myAll.filter((b) => b.ApprovalStatus === 'Disahkan').length}
            </div>
          </div>
          <div className="card-3d card-3d-hover rounded-2xl px-4 py-3">
            <div className="text-[11px] font-medium text-slate-500">Jam Aktif</div>
            <div className="text-2xl font-bold text-[#0f2942] mt-0.5 font-mono tabular-nums">
              {fmtHours(activeHours)}
            </div>
          </div>
        </div>

        <div className="card-3d rounded-2xl p-3 sm:p-4 no-print">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-3">
            <div className="col-span-2 lg:col-span-1">
              <label className="hidden sm:block text-xs font-medium text-slate-600 mb-1">Carian</label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={mySearch}
                  onChange={(e) => setMySearch(e.target.value)}
                  placeholder="Cari ID, bilik, tujuan..."
                  className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-base sm:text-sm text-slate-800 shadow-inner"
                />
              </div>
            </div>
            <div>
              <label className="hidden sm:block text-xs font-medium text-slate-600 mb-1">Status</label>
              <select
                value={myStatus}
                onChange={(e) => setMyStatus(e.target.value)}
                className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-sm text-slate-800"
              >
                <option value="all">Semua Status</option>
                <option value="Menunggu">Menunggu</option>
                <option value="Disahkan">Disahkan</option>
                <option value="Ditolak">Ditolak</option>
              </select>
            </div>
            <div>
              <label className="hidden sm:block text-xs font-medium text-slate-600 mb-1">Jenis</label>
              <select
                value={myRecur}
                onChange={(e) => setMyRecur(e.target.value)}
                className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-sm text-slate-800"
              >
                <option value="all">Semua Jenis</option>
                <option value="Once">Sekali</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
              </select>
            </div>
            <div>
              <label className="hidden sm:block text-xs font-medium text-slate-600 mb-1">MainBlock</label>
              <select
                value={myBlock}
                onChange={(e) => setMyBlock(e.target.value)}
                className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-sm text-slate-800"
              >
                <option value="">Semua Blok</option>
                {BLOCK_ORDER.map((blk) => (
                  <option key={blk} value={blk}>
                    {blk}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="hidden sm:block text-xs font-medium text-slate-600 mb-1">Tarikh</label>
              <input
                type="date"
                value={myDate}
                onChange={(e) => setMyDate(e.target.value)}
                className="w-full h-11 sm:h-9 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-sm text-slate-800 shadow-inner"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            <strong className="font-mono tabular-nums">{myFiltered.length}</strong> /{' '}
            <strong className="font-mono tabular-nums">{myAll.length}</strong> tempahan saya
          </span>
          <span className="text-blue-700 font-medium no-print">Ketik untuk detail ›</span>
        </div>

        {/* Mobile Card Tap List */}
        <div className="space-y-2.5 md:hidden">
          {myFiltered.length > 0 ? (
            myFiltered.map((b) => (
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
                  <div className="text-xs text-slate-700 truncate">
                    <span className="font-semibold">{b.PIC}</span> — {b.Purpose}
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
              </button>
            ))
          ) : (
            <div className="card-3d rounded-2xl py-10 px-5 text-center text-slate-500">
              <div className="font-semibold text-slate-800 mb-1">Tiada tempahan ditemui</div>
              <button
                type="button"
                onClick={() => onQuickBook({ mode: 'Daily', date: DEFAULT_DATE })}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl btn-3d-navy text-sm font-semibold"
              >
                <Plus className="w-4 h-4" />
                Buat Tempahan
              </button>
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
                {myFiltered.length > 0 ? (
                  myFiltered.map((b) => (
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
                      className="border-b border-slate-100 last:border-b-0 hover:bg-blue-50/60 transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-3 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                        {b.ID}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="font-semibold text-slate-900 font-mono text-xs tabular-nums">
                          {b.Date}
                        </div>
                        <div className="text-[11px] text-slate-500">{DAY_NAMES[getDow(b.Date)]}</div>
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
                        <div className="font-semibold text-slate-900">{b.Purpose}</div>
                        <div className="text-[11px] text-slate-500">
                          {b.PIC}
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
                          <div className="font-mono text-[11px] text-slate-500">{b.SeriesID}</div>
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
                      Tiada tempahan ditemui.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  const isWeekly = stafMode === 'Weekly';
  const activeFilterCount =
    (stafBlock ? 1 : 0) + (stafAvail !== 'all' ? 1 : 0) + (stafView === 'timeline' ? 1 : 0);

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Horizontal Thumb-Zone Date Carousel (snap-scrolling on mobile) */}
      <div className="flex md:grid md:grid-cols-7 gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-3 px-3 md:mx-0 md:px-0 pb-1 no-print">
        {weekDates.map((d) => {
          const dt = parseYMD(d);
          const cnt = bookings.filter(
            (b) => b.Date === d && b.ApprovalStatus !== 'Ditolak'
          ).length;
          const isActive = d === stafDate;
          return (
            <button
              key={d}
              type="button"
              onClick={() => setStafDate(d)}
              className={`shrink-0 snap-center min-w-[72px] min-h-[64px] rounded-2xl px-3 py-2 text-center transition-all ${
                isActive
                  ? 'btn-3d-navy'
                  : 'btn-3d text-slate-800'
              }`}
            >
              <div className={`text-[11px] font-semibold ${isActive ? 'text-slate-200' : 'text-slate-500'}`}>
                {dt ? DAY_SHORT[dt.getDay()] : ''}
              </div>
              <div className="text-sm font-bold font-mono tabular-nums mt-0.5">
                {dt ? `${dt.getDate()} ${MONTH_SHORT[dt.getMonth()]}` : d}
              </div>
              <div
                className={`text-[10.5px] mt-0.5 ${
                  isActive
                    ? 'text-blue-200'
                    : cnt > 0
                      ? 'text-blue-700 font-semibold'
                      : 'text-slate-400'
                }`}
              >
                {cnt > 0 ? `${cnt} temp.` : 'Kosong'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Compact Mobile-First Search + Toggle Toolbar */}
      <div className="card-3d rounded-2xl p-2.5 sm:p-4 space-y-2.5 sm:space-y-3 no-print">
        {/* Top Row: always visible on mobile */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={stafSearch}
              onChange={(e) => setStafSearch(e.target.value)}
              placeholder="Cari bilik atau nama..."
              className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-base md:text-sm text-slate-800 shadow-inner focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="inline-flex p-1 inset-3d rounded-xl md:rounded-lg h-11 md:h-9 items-center shrink-0">
            <button
              type="button"
              onClick={() => setStafMode('Daily')}
              className={`px-2.5 sm:px-3 h-full rounded-lg md:rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
                !isWeekly
                  ? 'btn-3d-blue'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daily
            </button>
            <button
              type="button"
              onClick={() => setStafMode('Weekly')}
              className={`px-2.5 sm:px-3 h-full rounded-lg md:rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
                isWeekly
                  ? 'btn-3d-violet'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Weekly
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowFiltersMobile((v) => !v)}
            className={`md:hidden h-11 w-11 rounded-xl inline-flex items-center justify-center shrink-0 relative ${
              showFiltersMobile || activeFilterCount > 0
                ? 'btn-3d-navy'
                : 'btn-3d text-slate-700'
            }`}
            aria-label="Tapis bilik"
          >
            <SlidersHorizontal className="w-4 h-4" />
            {activeFilterCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-bold font-mono inline-flex items-center justify-center shadow">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {/* Secondary Filters: collapsible on mobile, always visible on desktop */}
        <div
          className={`${
            showFiltersMobile ? 'grid' : 'hidden'
          } md:flex md:flex-wrap grid-cols-1 sm:grid-cols-2 items-end gap-2.5 md:gap-3 pt-2 md:pt-0 border-t border-slate-100 md:border-t-0`}
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Tarikh</label>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStafDate(addDaysYMD(stafDate, -1))}
                className="h-11 w-11 md:h-9 md:w-9 inline-flex items-center justify-center rounded-xl md:rounded-lg btn-3d text-slate-700"
                aria-label="Hari sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="date"
                value={stafDate}
                onChange={(e) => setStafDate(e.target.value)}
                className="flex-1 md:flex-none h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-sm font-mono text-slate-800 shadow-inner"
              />
              <button
                type="button"
                onClick={() => setStafDate(addDaysYMD(stafDate, 1))}
                className="h-11 w-11 md:h-9 md:w-9 inline-flex items-center justify-center rounded-xl md:rounded-lg btn-3d text-slate-700"
                aria-label="Hari seterusnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setStafDate('2026-12-21')}
                className="hidden sm:inline-flex items-center h-9 px-2.5 rounded-lg btn-3d text-xs font-medium text-slate-700"
              >
                21 Dis
              </button>
              <button
                type="button"
                onClick={() => setStafDate('2026-12-22')}
                className="hidden sm:inline-flex items-center h-9 px-2.5 rounded-lg btn-3d text-xs font-medium text-slate-700"
              >
                22 Dis
              </button>
            </div>
          </div>

          <div className="md:min-w-[165px]">
            <label className="block text-xs font-medium text-slate-600 mb-1">MainBlock</label>
            <select
              value={stafBlock}
              onChange={(e) => setStafBlock(e.target.value)}
              className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800"
            >
              <option value="">Semua Blok ({rooms.length})</option>
              {BLOCK_ORDER.map((blk) => (
                <option key={blk} value={blk}>
                  {blk}
                </option>
              ))}
            </select>
          </div>

          <div className="md:min-w-[155px]">
            <label className="block text-xs font-medium text-slate-600 mb-1">Status Bilik</label>
            <select
              value={stafAvail}
              onChange={(e) =>
                setStafAvail(e.target.value as 'all' | 'booked' | 'free' | 'maint')
              }
              className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800"
            >
              <option value="all">Semua</option>
              <option value="booked">Ada Tempahan</option>
              <option value="free">Kosong Sepenuhnya</option>
              <option value="maint">Penyelenggaraan</option>
            </select>
          </div>

          {!isWeekly && (
            <div className="sm:col-span-2 md:col-span-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">Paparan</label>
              <div className="inline-flex w-full md:w-auto p-1 inset-3d rounded-xl md:rounded-lg h-11 md:h-9 items-center">
                <button
                  type="button"
                  onClick={() => setStafView('cards')}
                  className={`flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 h-full rounded-lg md:rounded-md text-xs font-semibold whitespace-nowrap transition-all ${
                    stafView === 'cards'
                      ? 'btn-3d text-slate-900'
                      : 'text-slate-600'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Kad
                </button>
                <button
                  type="button"
                  onClick={() => setStafView('timeline')}
                  className={`flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 h-full rounded-lg md:rounded-md text-xs font-semibold whitespace-nowrap transition-all ${
                    stafView === 'timeline'
                      ? 'btn-3d text-slate-900'
                      : 'text-slate-600'
                  }`}
                >
                  <Rows3 className="w-3.5 h-3.5" />
                  Garis Masa
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Weekly mode banner */}
      {isWeekly && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 card-3d-subtle border-violet-200/90 text-violet-950 px-4 py-3 rounded-2xl text-xs sm:text-sm no-print">
          <span>
            <strong>Mod Mingguan</strong> — Ketik sel hari untuk tempahan berulang.
          </span>
          <button
            type="button"
            onClick={() => onQuickBook({ mode: 'Weekly', date: stafDate })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl btn-3d-violet text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            Tempahan Weekly
          </button>
        </div>
      )}

      {/* Meta strip + Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div>
          {isWeekly
            ? `${formatDateShort(weekDates[0])} – ${formatDateShort(weekDates[6])} · ${filteredRooms.length} bilik`
            : `${formatDateMY(stafDate)} · ${filteredRooms.length} bilik · ${dayBookings.length} tempahan`}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium text-slate-700 text-[11px]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-50 border border-emerald-600" />
            Kosong
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-50 border border-amber-600" />
            Saya
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-50 border border-rose-600" />
            Ditempah
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm hatch-pending-dot border border-orange-500" />
            Menunggu
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-slate-200 border border-slate-500" />
            Selenggara
          </span>
        </div>
      </div>

      {/* Main Content */}
      {filteredRooms.length === 0 ? (
        <div className="card-3d rounded-2xl py-12 px-6 text-center text-slate-500">
          <div className="font-semibold text-slate-800 mb-1">Tiada bilik sepadan</div>
          <div className="text-sm">Cuba ubah carian atau penapis MainBlock.</div>
        </div>
      ) : isWeekly ? (
        <WeeklyTimeline
          rooms={filteredRooms}
          weekBookings={weekBookings}
          weekDates={weekDates}
          activeDate={stafDate}
          onQuickBook={onQuickBook}
          onOpenDetail={onOpenDetail}
        />
      ) : stafView === 'timeline' ? (
        <DailyTimeline
          rooms={filteredRooms}
          dayBookings={dayBookings}
          dateStr={stafDate}
          onQuickBook={onQuickBook}
          onOpenDetail={onOpenDetail}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
          {filteredRooms.map((r) => {
            const isMaint = r.status === 'Penyelenggaraan';
            const rb = dayBookings
              .filter((b) => b.Room === r.title)
              .sort((a, b) => toMin(a.StartTime) - toMin(b.StartTime));
            const facs = parseFacilityTags(r.desc);

            return (
              <article
                key={r.code}
                className={`rounded-2xl p-3.5 sm:p-4 flex flex-col gap-3 print-break-inside-avoid ${
                  isMaint
                    ? 'card-3d-maint'
                    : 'card-3d card-3d-hover'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] text-slate-500 font-medium">
                      <span className="font-mono font-semibold text-slate-600">{r.code}</span>
                      <span className="mx-1.5">·</span>
                      <span className={isMaint ? 'text-rose-700 font-semibold' : ''}>
                        {isMaint ? 'Penyelenggaraan' : r.mainBlock}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#0f2942] mt-0.5 truncate">
                      {r.title}
                      {r.driveTitle !== r.title && (
                        <span className="text-xs font-normal text-slate-500 ml-1.5">
                          ({r.driveTitle})
                        </span>
                      )}
                    </h3>
                    <div className="text-xs text-slate-500 truncate">{r.fullName}</div>
                  </div>
                </div>

                {isMaint && r.maintNote && (
                  <div className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    Nota: {r.maintNote}
                  </div>
                )}

                {facs.length > 0 && (
                  <div className="text-xs text-slate-600 flex flex-wrap gap-x-2 gap-y-0.5">
                    {facs.map((f, i) => (
                      <span key={`${f.text}-${i}`} className="inline-flex items-center">
                        {i > 0 && <span className="text-slate-300 mr-2">·</span>}
                        <span
                          className={
                            f.tone === 'amber'
                              ? 'text-amber-700 font-medium'
                              : f.tone === 'blue'
                                ? 'text-blue-800 font-semibold'
                                : 'text-slate-700'
                          }
                        >
                          {f.text}
                        </span>
                      </span>
                    ))}
                  </div>
                )}

                {/* Mobile-first 2-col slot grid so APPLICANT NAME is clearly readable! */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 2xl:grid-cols-5 gap-2">
                  {SLOTS_1H.map((sl) => {
                    if (isMaint) {
                      return (
                        <button
                          key={sl.start}
                          type="button"
                          disabled
                        className="min-h-[54px] sm:min-h-[50px] rounded-xl py-2 px-2.5 text-left bg-slate-200/80 text-slate-500 border border-slate-300 slot-3d cursor-not-allowed flex flex-col justify-center"
                        >
                          <span className="font-mono text-[11px] font-semibold">
                            {sl.start}–{sl.end}
                          </span>
                          <span className="text-[11px] truncate">Tutup</span>
                        </button>
                      );
                    }
                    const hit = rb.find((b) =>
                      isOverlap(sl.start, sl.end, b.StartTime, b.EndTime)
                    );
                    if (hit) {
                      const cls =
                        hit.ApprovalStatus === 'Menunggu'
                          ? 'hatch-pending border-orange-400 text-orange-950'
                          : hit.IsMine === 'Yes'
                            ? 'bg-amber-50 border-amber-400 text-amber-950'
                            : 'bg-rose-50 border-rose-400 text-rose-950';
                      const subLabel =
                        hit.ApprovalStatus === 'Menunggu' ? 'Menunggu' : 'Ditempah';
                      return (
                        <button
                          key={sl.start}
                          type="button"
                          onClick={() => onOpenDetail(hit.ID)}
                          title={`${sl.start}–${sl.end} · ${hit.PIC} (${hit.Purpose})`}
                          className={`min-h-[54px] sm:min-h-[50px] rounded-xl py-1.5 px-2.5 text-left border slot-3d flex flex-col justify-center ${cls}`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[11px] font-bold">
                              {sl.label}
                            </span>
                            <span className="text-[9.5px] font-semibold opacity-80 truncate">
                              {subLabel}
                            </span>
                          </div>
                          <span className="text-[12px] font-bold truncate mt-0.5 leading-tight">
                            {hit.PIC || 'Tanpa Nama'}
                          </span>
                        </button>
                      );
                    }
                    return (
                      <button
                        key={sl.start}
                        type="button"
                        onClick={() =>
                          onQuickBook({
                            room: r.title,
                            date: stafDate,
                            start: sl.start,
                            end: sl.end,
                            mode: 'Daily',
                          })
                        }
                        className="min-h-[54px] sm:min-h-[50px] rounded-xl py-1.5 px-2.5 text-left bg-emerald-50 border border-emerald-300 text-emerald-900 hover:bg-emerald-100 slot-3d flex flex-col justify-center"
                      >
                        <span className="font-mono text-[11px] font-bold">
                          {sl.label}
                        </span>
                        <span className="text-[11px] text-emerald-700 mt-0.5">
                          Kosong
                        </span>
                      </button>
                    );
                  })}
                </div>

                {rb.length > 0 && (
                  <div className="pt-2.5 border-t border-slate-100 flex flex-col gap-1.5">
                    {rb.map((b) => {
                      const tone =
                        b.ApprovalStatus === 'Menunggu'
                          ? 'bg-orange-50 border-orange-200 text-orange-950'
                          : b.IsMine === 'Yes'
                            ? 'bg-amber-50 border-amber-200 text-amber-950'
                            : 'bg-rose-50 border-rose-200 text-rose-950';
                      return (
                        <button
                          key={b.ID}
                          type="button"
                          onClick={() => onOpenDetail(b.ID)}
                          className={`w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl border slot-3d text-xs text-left ${tone}`}
                        >
                          <div className="min-w-0">
                            <div className="font-bold truncate">
                              {b.PIC || 'Tanpa Nama'}{' '}
                              <span className="font-normal opacity-80">
                                · {b.Purpose}
                              </span>
                            </div>
                            <div className="font-mono text-[10.5px] opacity-80">
                              {b.StartTime}–{b.EndTime} · {b.ID}
                              {b.ApprovalStatus === 'Menunggu' ? ' · Menunggu' : ''}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 shrink-0 opacity-70" />
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-auto pt-1 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    {isMaint
                      ? 'Sementara ditutup'
                      : rb.length > 0
                        ? `${rb.length} tempahan hari ini`
                        : 'Semua slot terbuka'}
                  </span>
                  <button
                    type="button"
                    disabled={isMaint}
                    onClick={() =>
                      onQuickBook({
                        room: r.title,
                        date: stafDate,
                        start: '08:00',
                        end: '09:00',
                        mode: 'Daily',
                      })
                    }
                    className="min-h-[44px] sm:min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-3d text-xs font-bold text-slate-800 disabled:opacity-50 whitespace-nowrap no-print"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tempah
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
