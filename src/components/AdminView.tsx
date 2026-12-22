import { useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  Download,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AdminTab,
  AuditLog,
  Booking,
  BookingModalPrefill,
  MainBlock,
  Room,
  Settings,
} from '../types';
import {
  ALL_PICS,
  BLOCK_COLORS,
  BLOCK_ORDER,
  DAY_NAMES,
} from '../data/masterData';
import {
  downloadFile,
  escapeCsvCell,
  fmtHours,
  getDow,
  shortPicLabel,
} from '../utils/bookingUtils';
import { ApprovalLabel, RoomStatusLabel } from './ScheduleWidgets';

interface AdminViewProps {
  activeTab: AdminTab;
  setActiveTab: (t: AdminTab) => void;
  rooms: Room[];
  bookings: Booking[];
  settings: Settings;
  onSaveSettings: (next: Settings) => void;
  logs: AuditLog[];
  onClearLogs: () => void;
  onOpenDetail: (id: string) => void;
  onOpenRoomEdit: (roomTitle: string) => void;
  onQuickBook: (prefill: BookingModalPrefill) => void;
  onOpenReset: () => void;
  onImportJsonFile: (file: File) => void;
  onJumpToPic: (pic: string) => void;
  onToast: (msg: string, type?: 'info' | 'success' | 'warn' | 'error') => void;
}

export function AdminView({
  activeTab,
  setActiveTab,
  rooms,
  bookings,
  settings,
  onSaveSettings,
  logs,
  onClearLogs,
  onOpenDetail,
  onOpenRoomEdit,
  onQuickBook,
  onOpenReset,
  onImportJsonFile,
  onJumpToPic,
  onToast,
}: AdminViewProps) {
  // All bookings filters
  const [admOwner, setAdmOwner] = useState<'all' | 'mine'>('all');
  const [admStatus, setAdmStatus] = useState('all');
  const [admRecur, setAdmRecur] = useState('all');
  const [admBlock, setAdmBlock] = useState('');
  const [admDate, setAdmDate] = useState('');
  const [admSearch, setAdmSearch] = useState('');

  // Rooms filters
  const [admRoomBlock, setAdmRoomBlock] = useState('');
  const [admRoomPic, setAdmRoomPic] = useState('');
  const [admRoomStatus, setAdmRoomStatus] = useState('all');
  const [admRoomSearch, setAdmRoomSearch] = useState('');

  // Settings draft
  const [draftApproval, setDraftApproval] = useState(settings.requireApproval);
  const [draftStaffName, setDraftStaffName] = useState(settings.staffName);
  const [logRoleFilter, setLogRoleFilter] = useState('all');

  useEffect(() => {
    setDraftApproval(settings.requireApproval);
    setDraftStaffName(settings.staffName);
  }, [settings.requireApproval, settings.staffName]);

  const filteredBookings = useMemo(() => {
    const q = admSearch.trim().toLowerCase();
    return bookings
      .filter((b) => {
        if (admOwner === 'mine' && b.IsMine !== 'Yes') return false;
        if (admStatus !== 'all' && b.ApprovalStatus !== admStatus) return false;
        if (admRecur !== 'all' && b.Recurrence !== admRecur) return false;
        if (admBlock && b.MainBlock !== admBlock) return false;
        if (admDate && b.Date !== admDate) return false;
        if (
          q &&
          ![
            b.ID,
            b.SeriesID,
            b.Room,
            b.MainBlock,
            b.Purpose,
            b.PIC,
            b.Unit,
            b.ApprovalStatus,
          ]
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
          a.Date.localeCompare(b.Date) || a.StartTime.localeCompare(b.StartTime)
      );
  }, [bookings, admOwner, admStatus, admRecur, admBlock, admDate, admSearch]);

  const filteredRooms = useMemo(() => {
    const q = admRoomSearch.trim().toLowerCase();
    return rooms.filter((r) => {
      if (admRoomBlock && r.mainBlock !== admRoomBlock) return false;
      if (admRoomPic && r.pic !== admRoomPic) return false;
      if (admRoomStatus !== 'all' && r.status !== admRoomStatus) return false;
      if (
        q &&
        ![r.code, r.title, r.driveTitle, r.fullName, r.pic, r.desc]
          .join(' ')
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rooms, admRoomBlock, admRoomPic, admRoomStatus, admRoomSearch]);

  const handleExportBookingsCsv = () => {
    const hdr = [
      'ID', 'Date', 'Room', 'RoomCode', 'MainBlock', 'StartTime', 'EndTime',
      'Hours', 'Purpose', 'PIC', 'Unit', 'Phone', 'Email', 'Notes', 'IsMine',
      'Recurrence', 'SeriesID', 'ApprovalStatus', 'RejectReason',
    ];
    const lines = [hdr.join(',')].concat(
      filteredBookings.map((b) => {
        const r = rooms.find((rm) => rm.title === b.Room);
        return [
          b.ID, b.Date, b.Room, r ? r.code : '', b.MainBlock, b.StartTime,
          b.EndTime, fmtHours(b.Hours), b.Purpose, b.PIC, b.Unit, b.Phone,
          b.Email, b.Notes, b.IsMine, b.Recurrence, b.SeriesID,
          b.ApprovalStatus, b.RejectReason,
        ]
          .map(escapeCsvCell)
          .join(',');
      })
    );
    downloadFile(
      'tempahan_pasum_pps.csv',
      '\uFEFF' + lines.join('\r\n'),
      'text/csv;charset=utf-8;'
    );
    onToast(`CSV dieksport (${filteredBookings.length} rekod).`, 'success');
  };

  const handleExportRoomsCsv = () => {
    const hdr = [
      'code', 'title', 'driveTitle', 'mainBlock', 'fullName',
      'pic', 'desc', 'status', 'maintNote', 'path',
    ];
    const lines = [hdr.join(',')].concat(
      rooms.map((r) =>
        hdr.map((k) => escapeCsvCell(r[k as keyof Room])).join(',')
      )
    );
    downloadFile(
      'senarai_55_bilik_pasum_pps.csv',
      '\uFEFF' + lines.join('\r\n'),
      'text/csv;charset=utf-8;'
    );
    onToast('Senarai 55 bilik dieksport.', 'success');
  };

  const handleExportJson = () => {
    downloadFile(
      'sandaran_pasum_pps.json',
      JSON.stringify({ bookings, settings, logs }, null, 2),
      'application/json'
    );
    onToast('Sandaran JSON dimuat turun.', 'success');
  };

  const handleExportLogsCsv = () => {
    const hdr = ['ts', 'role', 'actor', 'action', 'detail'];
    const lines = [hdr.join(',')].concat(
      logs.map((l) =>
        hdr.map((k) => escapeCsvCell(l[k as keyof AuditLog])).join(',')
      )
    );
    downloadFile(
      'log_audit_pasum_pps.csv',
      '\uFEFF' + lines.join('\r\n'),
      'text/csv;charset=utf-8;'
    );
    onToast('Log audit dieksport.', 'success');
  };

  if (activeTab === 'summary') {
    const totalRooms = rooms.length;
    const activeRooms = rooms.filter((r) => r.status === 'Aktif').length;
    const totalHrs = bookings
      .filter((b) => b.ApprovalStatus !== 'Ditolak')
      .reduce((s, b) => s + Number(b.Hours || 0), 0);

    const blockStats = BLOCK_ORDER.map((blk) => {
      const bR = rooms.filter((r) => r.mainBlock === blk);
      const bB = bookings.filter(
        (b) => b.MainBlock === blk && b.ApprovalStatus !== 'Ditolak'
      );
      const hrs = bB.reduce((s, b) => s + Number(b.Hours || 0), 0);
      return {
        blk,
        rooms: bR.length,
        active: bR.filter((r) => r.status === 'Aktif').length,
        bookings: bB.length,
        hours: hrs,
        pctR: (bR.length / totalRooms) * 100,
        pctH: totalHrs > 0 ? (hrs / totalHrs) * 100 : 0,
      };
    });
    const maxHrs = Math.max(1, ...blockStats.map((s) => s.hours));
    const maxRm = Math.max(1, ...blockStats.map((s) => s.rooms));

    const picStats = ALL_PICS.map((p) => {
      const pR = rooms.filter((r) => r.pic === p);
      const set = new Set(pR.map((r) => r.title));
      const pB = bookings.filter(
        (b) => set.has(b.Room) && b.ApprovalStatus !== 'Ditolak'
      );
      const pending = bookings.filter(
        (b) => set.has(b.Room) && b.ApprovalStatus === 'Menunggu'
      ).length;
      return {
        pic: p,
        rooms: pR.length,
        bookings: pB.length,
        hours: pB.reduce((s, b) => s + Number(b.Hours || 0), 0),
        pending,
      };
    });

    const agg: Record<
      string,
      { room: string; block: MainBlock; count: number; hours: number }
    > = {};
    bookings
      .filter((b) => b.ApprovalStatus !== 'Ditolak')
      .forEach((b) => {
        if (!agg[b.Room]) {
          agg[b.Room] = {
            room: b.Room,
            block: b.MainBlock as MainBlock,
            count: 0,
            hours: 0,
          };
        }
        agg[b.Room].count++;
        agg[b.Room].hours += Number(b.Hours || 0);
      });
    const topRooms = Object.values(agg)
      .sort((a, b) => b.hours - a.hours)
      .slice(0, 6);
    const maxTop = Math.max(1, ...topRooms.map((x) => x.hours));

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="card-3d card-3d-hover rounded-2xl px-4 py-3.5">
            <div className="text-xs font-medium text-slate-500">Jumlah Bilik</div>
            <div className="text-2xl font-bold text-[#0f2942] mt-1 font-mono tabular-nums">
              {totalRooms}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {activeRooms} aktif · {totalRooms - activeRooms} selenggara
            </div>
          </div>
          <div className="card-3d card-3d-hover rounded-2xl px-4 py-3.5">
            <div className="text-xs font-medium text-slate-500">Jumlah Tempahan</div>
            <div className="text-2xl font-bold text-[#0f2942] mt-1 font-mono tabular-nums">
              {bookings.length}
            </div>
          </div>
          <div className="card-3d card-3d-hover rounded-2xl px-4 py-3.5">
            <div className="text-xs font-medium text-slate-500">Menunggu</div>
            <div className="text-2xl font-bold text-amber-700 mt-1 font-mono tabular-nums">
              {bookings.filter((b) => b.ApprovalStatus === 'Menunggu').length}
            </div>
          </div>
          <div className="card-3d card-3d-hover rounded-2xl px-4 py-3.5">
            <div className="text-xs font-medium text-slate-500">Jam Terpakai</div>
            <div className="text-2xl font-bold text-[#0f2942] mt-1 font-mono tabular-nums">
              {fmtHours(totalHrs)}
            </div>
          </div>
          <div className="card-3d card-3d-hover rounded-2xl px-4 py-3.5 col-span-2 md:col-span-1">
            <div className="text-xs font-medium text-slate-500">Siri Berulang</div>
            <div className="text-2xl font-bold text-[#0f2942] mt-1 font-mono tabular-nums">
              {bookings.filter((b) => b.Recurrence !== 'Once').length}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {bookings.filter((b) => b.Recurrence === 'Daily').length} Daily ·{' '}
              {bookings.filter((b) => b.Recurrence === 'Weekly').length} Weekly
            </div>
          </div>
        </div>

        <div className="card-3d rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0f2942]">
              Ringkasan Mengikut MainBlock
            </h3>
            <span className="text-[11px] sm:text-xs text-slate-500 no-print">
              Ketik untuk tapis
            </span>
          </div>
          {/* Mobile tap list */}
          <div className="md:hidden divide-y divide-slate-100">
            {blockStats.map((s) => (
              <button
                key={s.blk}
                type="button"
                onClick={() => {
                  setAdmRoomBlock(s.blk);
                  setActiveTab('rooms');
                }}
                className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 active:bg-blue-50/70"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900">{s.blk}</div>
                  <div className="text-[11px] text-slate-600 font-mono tabular-nums mt-0.5">
                    {s.active}/{s.rooms} aktif · {s.bookings} temp. · {fmtHours(s.hours)} jam
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono font-semibold text-slate-700 tabular-nums">
                    {s.pctH.toFixed(0)}%
                  </span>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </button>
            ))}
          </div>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4 text-left">MainBlock</th>
                  <th className="py-2.5 px-3 text-right">Bilik</th>
                  <th className="py-2.5 px-3 text-right">Aktif</th>
                  <th className="py-2.5 px-3 text-right">Tempahan</th>
                  <th className="py-2.5 px-3 text-right">Jam</th>
                  <th className="py-2.5 px-3 text-right">% Bilik</th>
                  <th className="py-2.5 px-4 text-right">% Jam</th>
                </tr>
              </thead>
              <tbody>
                {blockStats.map((s) => (
                  <tr
                    key={s.blk}
                    onClick={() => {
                      setAdmRoomBlock(s.blk);
                      setActiveTab('rooms');
                    }}
                    className="border-b border-slate-100 last:border-b-0 hover:bg-blue-50/60 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      {s.blk}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {s.rooms}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {s.active}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {s.bookings}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {fmtHours(s.hours)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                      {s.pctR.toFixed(1)}%
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                      {s.pctH.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card-3d rounded-2xl p-4">
            <h3 className="text-sm font-bold text-[#0f2942] mb-4">
              Jam Terpakai Mengikut MainBlock
            </h3>
            <div className="space-y-3">
              {blockStats.map((s) => (
                <div key={s.blk}>
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-slate-700">{s.blk}</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {fmtHours(s.hours)} jam
                    </span>
                  </div>
                  <div className="h-3 inset-3d rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(s.hours / maxHrs) * 100}%`,
                        backgroundColor: BLOCK_COLORS[s.blk],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card-3d rounded-2xl p-4">
            <h3 className="text-sm font-bold text-[#0f2942] mb-4">
              Taburan Bilik Mengikut MainBlock
            </h3>
            <div className="space-y-3">
              {blockStats.map((s) => (
                <div key={s.blk}>
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-slate-700">{s.blk}</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {s.rooms} bilik
                    </span>
                  </div>
                  <div className="h-3 inset-3d rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(s.rooms / maxRm) * 100}%`,
                        backgroundColor: BLOCK_COLORS[s.blk],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card-3d rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0f2942]">
                Pecahan Mengikut PIC Bilik
              </h3>
              <span className="text-[11px] sm:text-xs text-slate-500 no-print">
                Ketik untuk buka PIC
              </span>
            </div>
            {/* Mobile tap list */}
            <div className="md:hidden divide-y divide-slate-100">
              {picStats.map((s) => (
                <button
                  key={s.pic}
                  type="button"
                  onClick={() => onJumpToPic(s.pic)}
                  className="w-full text-left px-4 py-3 flex items-center justify-between gap-3 active:bg-emerald-50/70"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {shortPicLabel(s.pic)}
                    </div>
                    <div className="text-[11px] text-slate-600 font-mono tabular-nums mt-0.5">
                      {s.rooms} bilik · {s.bookings} temp. · {fmtHours(s.hours)} jam
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {s.pending > 0 && (
                      <span className="text-xs font-mono font-bold text-orange-700 tabular-nums">
                        {s.pending} tunggu
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                </button>
              ))}
            </div>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                    <th className="py-2 px-4 text-left">PIC Bilik</th>
                    <th className="py-2 px-2 text-right">Bilik</th>
                    <th className="py-2 px-2 text-right">Temp.</th>
                    <th className="py-2 px-2 text-right">Jam</th>
                    <th className="py-2 px-4 text-right">Menunggu</th>
                  </tr>
                </thead>
                <tbody>
                  {picStats.map((s) => (
                    <tr
                      key={s.pic}
                      onClick={() => onJumpToPic(s.pic)}
                      className="border-b border-slate-100 last:border-b-0 hover:bg-emerald-50/60 transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-4 text-xs font-semibold text-slate-900">
                        {shortPicLabel(s.pic)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">
                        {s.rooms}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">
                        {s.bookings}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-xs tabular-nums">
                        {fmtHours(s.hours)}
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono text-xs font-semibold tabular-nums ${
                          s.pending > 0 ? 'text-orange-700' : 'text-slate-400'
                        }`}
                      >
                        {s.pending}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card-3d rounded-2xl p-4">
            <h3 className="text-sm font-bold text-[#0f2942] mb-4">
              Bilik Paling Kerap Ditempah
            </h3>
            {topRooms.length > 0 ? (
              <div className="space-y-3">
                {topRooms.map((x) => (
                  <div key={x.room}>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-slate-800 font-semibold">{x.room}</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        {fmtHours(x.hours)} jam · {x.count}x
                      </span>
                    </div>
                    <div className="h-3 inset-3d rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(x.hours / maxTop) * 100}%`,
                          backgroundColor: BLOCK_COLORS[x.block] || '#1d4ed8',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-slate-500">Tiada data tempahan aktif.</div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'all') {
    return (
      <div className="space-y-4">
        <div className="card-3d rounded-2xl p-3 sm:p-4 no-print">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-2 sm:gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Pemilikan</label>
              <select
                value={admOwner}
                onChange={(e) => setAdmOwner(e.target.value as 'all' | 'mine')}
                className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-sm"
              >
                <option value="all">Semua</option>
                <option value="mine">Saya</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
              <select
                value={admStatus}
                onChange={(e) => setAdmStatus(e.target.value)}
                className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-sm"
              >
                <option value="all">Semua</option>
                <option value="Menunggu">Menunggu</option>
                <option value="Disahkan">Disahkan</option>
                <option value="Ditolak">Ditolak</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Jenis</label>
              <select
                value={admRecur}
                onChange={(e) => setAdmRecur(e.target.value)}
                className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-sm"
              >
                <option value="all">Semua</option>
                <option value="Once">Once</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">MainBlock</label>
              <select
                value={admBlock}
                onChange={(e) => setAdmBlock(e.target.value)}
                className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-sm"
              >
                <option value="">Semua Blok</option>
                {BLOCK_ORDER.map((blk) => (
                  <option key={blk} value={blk}>
                    {blk}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">Tarikh</label>
              <input
                type="date"
                value={admDate}
                onChange={(e) => setAdmDate(e.target.value)}
                className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-sm font-mono shadow-inner"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">Carian</label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={admSearch}
                  onChange={(e) => setAdmSearch(e.target.value)}
                  placeholder="ID, bilik, pemohon..."
                  className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-base md:text-sm shadow-inner"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 no-print">
          <span className="text-xs text-slate-600">
            Menunjukkan <strong className="font-mono tabular-nums">{filteredBookings.length}</strong> rekod · ketik baris untuk urus
          </span>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onQuickBook({ mode: 'Daily' })}
              className="min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl btn-3d-navy text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              Tempahan
            </button>
            <button
              type="button"
              onClick={handleExportBookingsCsv}
              className="min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl btn-3d text-xs font-semibold text-slate-700"
            >
              <Download className="w-3.5 h-3.5" />
              Eksport CSV
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl btn-3d text-xs font-semibold text-slate-700"
            >
              <Download className="w-3.5 h-3.5" />
              Sandaran JSON
            </button>
            <label className="min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl btn-3d text-xs font-semibold text-slate-700 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Import JSON
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onImportJsonFile(f);
                  e.target.value = '';
                }}
              />
            </label>
            <button
              type="button"
              onClick={onOpenReset}
              className="col-span-2 sm:col-span-1 min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-xl btn-3d border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Demo
            </button>
          </div>
        </div>

        <div className="card-3d rounded-2xl overflow-hidden">
          {/* Mobile card tap list */}
          <div className="md:hidden divide-y divide-slate-100">
            {filteredBookings.length > 0 ? (
              filteredBookings.map((b) => {
                const r = rooms.find((rm) => rm.title === b.Room);
                return (
                  <button
                    key={b.ID}
                    type="button"
                    onClick={() => onOpenDetail(b.ID)}
                    className="w-full text-left p-4 hover:bg-blue-50/50 active:bg-blue-50 transition-colors flex flex-col gap-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#0f2942] truncate">
                          {b.Room}
                          {r && (
                            <span className="ml-1.5 font-mono text-[11px] font-medium text-slate-500">
                              {r.code}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono text-slate-600 tabular-nums mt-0.5">
                          {b.ID} · {b.Date} · {b.StartTime}–{b.EndTime}
                        </div>
                      </div>
                      <ApprovalLabel status={b.ApprovalStatus} />
                    </div>
                    <div className="text-xs font-semibold text-slate-900 line-clamp-1">
                      {b.Purpose}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                      <span className="truncate font-medium text-slate-800">
                        Pemohon: {b.PIC || '—'}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="py-12 px-4 text-center text-sm text-slate-500">
                Tiada rekod tempahan sepadan.
              </div>
            )}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3">ID</th>
                  <th className="py-2.5 px-3">Tarikh</th>
                  <th className="py-2.5 px-3">Bilik / Kod</th>
                  <th className="py-2.5 px-3">MainBlock</th>
                  <th className="py-2.5 px-3">Masa &amp; Jam</th>
                  <th className="py-2.5 px-3">Pemohon &amp; Tujuan</th>
                  <th className="py-2.5 px-3">Jenis / Siri</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.length > 0 ? (
                  filteredBookings.map((b) => {
                    const r = rooms.find((rm) => rm.title === b.Room);
                    return (
                      <tr
                        key={b.ID}
                        tabIndex={0}
                        onClick={() => onOpenDetail(b.ID)}
                        className="border-b border-slate-100 last:border-b-0 hover:bg-blue-50/60 cursor-pointer"
                      >
                        <td className="py-2.5 px-3 font-mono text-xs font-semibold text-slate-700">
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
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="font-semibold text-slate-900">{b.Room}</span>
                          {r && (
                            <span className="ml-1.5 font-mono text-[11px] text-slate-500">
                              {r.code}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                          {b.MainBlock}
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
                        <td className="py-2.5 px-3 whitespace-nowrap text-xs">
                          <span
                            className={
                              b.Recurrence === 'Weekly'
                                ? 'text-violet-700 font-medium'
                                : 'text-slate-600'
                            }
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
                            <ChevronRight className="w-4 h-4 text-slate-400" />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500">
                      Tiada rekod tempahan sepadan.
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

  if (activeTab === 'rooms') {
    return (
      <div className="space-y-4">
        <div className="card-3d rounded-2xl p-3 sm:p-4 no-print">
          <div className="grid grid-cols-2 md:flex md:flex-wrap items-end gap-2 sm:gap-3">
            <div className="md:min-w-[165px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">MainBlock</label>
              <select
                value={admRoomBlock}
                onChange={(e) => setAdmRoomBlock(e.target.value)}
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
            <div className="md:min-w-[180px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">PIC</label>
              <select
                value={admRoomPic}
                onChange={(e) => setAdmRoomPic(e.target.value)}
                className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-sm"
              >
                <option value="">Semua PIC</option>
                {ALL_PICS.map((p) => (
                  <option key={p} value={p}>
                    {shortPicLabel(p)}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-span-2 sm:col-span-1 md:min-w-[150px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
              <select
                value={admRoomStatus}
                onChange={(e) => setAdmRoomStatus(e.target.value)}
                className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-2.5 text-base md:text-sm"
              >
                <option value="all">Semua</option>
                <option value="Aktif">Aktif</option>
                <option value="Penyelenggaraan">Penyelenggaraan</option>
              </select>
            </div>
            <div className="col-span-2 sm:col-span-1 md:flex-1 md:min-w-[190px]">
              <label className="block text-xs font-medium text-slate-600 mb-1">Carian</label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={admRoomSearch}
                  onChange={(e) => setAdmRoomSearch(e.target.value)}
                  placeholder="Kod R01–R55, nama, PIC..."
                  className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-base md:text-sm shadow-inner"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={handleExportRoomsCsv}
              className="col-span-2 md:col-span-1 h-11 md:h-9 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl btn-3d text-xs font-semibold text-slate-700 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Eksport 55 Bilik CSV
            </button>
          </div>
        </div>

        {/* Mobile room card list */}
        <div className="space-y-2.5 md:hidden">
          {filteredRooms.map((r) => (
            <div key={r.code} className={`${r.status === 'Penyelenggaraan' ? 'card-3d-maint' : 'card-3d'} rounded-2xl p-3.5 space-y-2`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500">
                    <span className="font-mono font-semibold text-slate-700">{r.code}</span>
                    <span className="mx-1.5">·</span>
                    <span>{r.mainBlock}</span>
                  </div>
                  <div className="text-sm font-bold text-[#0f2942] truncate">{r.title}</div>
                  <div className="text-xs text-slate-600 truncate">{r.fullName}</div>
                </div>
                <RoomStatusLabel status={r.status} />
              </div>
              <div className="text-xs text-slate-600 space-y-0.5">
                <div className="truncate">PIC: {shortPicLabel(r.pic)}</div>
                {r.desc && <div className="text-slate-700">{r.desc}</div>}
                {r.maintNote && <div className="text-rose-700 font-medium">Nota: {r.maintNote}</div>}
              </div>
              <button
                type="button"
                onClick={() => onOpenRoomEdit(r.title)}
                className="w-full min-h-[44px] rounded-xl btn-3d text-xs font-bold text-slate-800 no-print"
              >
                Edit Bilik
              </button>
            </div>
          ))}
        </div>

        <div className="hidden md:block card-3d rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-3">Kod</th>
                  <th className="py-2.5 px-3">Title / Alias</th>
                  <th className="py-2.5 px-3">Nama Penuh</th>
                  <th className="py-2.5 px-3">MainBlock</th>
                  <th className="py-2.5 px-3">PIC Bilik</th>
                  <th className="py-2.5 px-3">Kemudahan &amp; Nota</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 no-print">Urus</th>
                </tr>
              </thead>
              <tbody>
                {filteredRooms.map((r) => (
                  <tr
                    key={r.code}
                    className="border-b border-slate-100 last:border-b-0 hover:bg-slate-50/70"
                  >
                    <td className="py-2.5 px-3 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                      {r.code}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{r.title}</div>
                      {r.driveTitle !== r.title && (
                        <div className="text-[11px] text-slate-500">{r.driveTitle}</div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-700">
                      <div>{r.fullName}</div>
                      <div className="font-mono text-[10.5px] text-slate-400">
                        {r.path}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-700 whitespace-nowrap">
                      {r.mainBlock}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 max-w-[210px]">
                      {r.pic}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-slate-600 max-w-[220px]">
                      <div>{r.desc || <span className="text-slate-400">—</span>}</div>
                      {r.maintNote && (
                        <div className="text-rose-700 font-medium mt-0.5">
                          Nota: {r.maintNote}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <RoomStatusLabel status={r.status} />
                    </td>
                    <td className="py-2.5 px-3 no-print whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onOpenRoomEdit(r.title)}
                        className="px-2.5 py-1 rounded-lg btn-3d text-xs font-semibold text-slate-700"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Tetapan & Log
  const filteredLogs = logs.filter(
    (l) => logRoleFilter === 'all' || l.role === logRoleFilter
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card-3d rounded-2xl p-5 space-y-4">
          <h3 className="text-sm font-bold text-[#0f2942]">
            Tetapan Pengesahan Tempahan
          </h3>
          <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draftApproval}
              onChange={(e) => setDraftApproval(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-blue-700"
            />
            <span>
              <strong>Manual</strong> — Perlukan pengesahan Penjaga Bilik (status awal: Menunggu). Nyah-tanda untuk <strong>Automatik — Terus Disahkan</strong>.
            </span>
          </label>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Nama Pengguna Staf Semasa
            </label>
            <input
              type="text"
              value={draftStaffName}
              onChange={(e) => setDraftStaffName(e.target.value)}
              className="w-full h-11 md:h-9 rounded-xl md:rounded-lg border border-slate-300 bg-white px-3 text-base md:text-sm shadow-inner"
            />
          </div>
          <button
            type="button"
            onClick={() =>
              onSaveSettings({
                requireApproval: draftApproval,
                staffName: draftStaffName.trim() || 'Saya (Demo)',
              })
            }
            className="w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2 rounded-xl btn-3d-navy text-xs font-semibold"
          >
            Simpan Tetapan
          </button>
        </div>

        <div className="card-3d rounded-2xl p-4 sm:p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#0f2942]">
            Storan Masa Nyata &amp; Sandaran Data
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Semua tempahan, pengesahan dan status bilik disegerakkan secara <strong>masa nyata (Server-Sent Events)</strong> kepada semua pengguna serentak dengan kunci atomik pelayan bagi mengelakkan pertindihan slot walaupun 100 pengguna menempah pada saat yang sama.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Data disimpan secara berpusat di pelayan (<code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">data/pasum_store.json</code>). Anda boleh memuat turun sandaran JSON atau CSV pada bila-bila masa.
          </p>
        </div>
      </div>

      <div className="card-3d rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <h3 className="text-sm font-bold text-[#0f2942]">
            Log Audit ({logs.length} rekod)
          </h3>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 no-print">
            <select
              value={logRoleFilter}
              onChange={(e) => setLogRoleFilter(e.target.value)}
              className="col-span-2 sm:col-span-1 h-10 sm:h-8 rounded-xl sm:rounded-lg border border-slate-300 bg-white px-2.5 text-base sm:text-xs"
            >
              <option value="all">Semua Peranan</option>
              <option value="Staf">Staf</option>
              <option value="Penjaga Bilik">Penjaga Bilik</option>
              <option value="Admin">Admin</option>
            </select>
            <button
              type="button"
              onClick={handleExportLogsCsv}
              className="h-10 sm:h-8 inline-flex items-center justify-center gap-1 px-2.5 rounded-xl sm:rounded-lg btn-3d text-xs font-semibold text-slate-700"
            >
              <Download className="w-3.5 h-3.5" />
              Eksport CSV
            </button>
            <button
              type="button"
              onClick={onClearLogs}
              className="h-10 sm:h-8 inline-flex items-center justify-center gap-1 px-2.5 rounded-xl sm:rounded-lg btn-3d border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Kosongkan
            </button>
          </div>
        </div>
        {/* Mobile audit log card list */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredLogs.length > 0 ? (
            filteredLogs.map((l, idx) => (
              <div key={`${l.ts}-${idx}`} className="p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="font-mono tabular-nums">{l.ts}</span>
                  <span className="font-semibold text-slate-700">{l.role}</span>
                </div>
                <div className="text-xs font-bold text-slate-900">{l.action}</div>
                <div className="text-xs text-slate-600 break-words">
                  <span className="font-medium text-slate-700">{l.actor}:</span> {l.detail}
                </div>
              </div>
            ))
          ) : (
            <div className="py-10 text-center text-sm text-slate-500">
              Tiada log audit untuk penapis ini.
            </div>
          )}
        </div>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-3">Tarikh / Masa</th>
                <th className="py-2.5 px-3">Peranan</th>
                <th className="py-2.5 px-3">Pelakon</th>
                <th className="py-2.5 px-3">Tindakan</th>
                <th className="py-2.5 px-3">Butiran</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length > 0 ? (
                filteredLogs.map((l, idx) => (
                  <tr
                    key={`${l.ts}-${idx}`}
                    className="border-b border-slate-100 last:border-b-0"
                  >
                    <td className="py-2 px-3 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                      {l.ts}
                    </td>
                    <td className="py-2 px-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                      {l.role}
                    </td>
                    <td className="py-2 px-3 text-xs text-slate-700">{l.actor}</td>
                    <td className="py-2 px-3 text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {l.action}
                    </td>
                    <td className="py-2 px-3 text-xs text-slate-600">{l.detail}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500">
                    Tiada log audit untuk penapis ini.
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
