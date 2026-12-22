import { ApprovalStatus, Booking, BookingModalPrefill, Room } from '../types';
import { DAY_SHORT, MONTH_SHORT } from '../data/masterData';
import { pad2, parseYMD, toMin } from '../utils/bookingUtils';

export function ApprovalLabel({ status }: { status: ApprovalStatus }) {
  const cls =
    status === 'Disahkan'
      ? 'text-emerald-700'
      : status === 'Menunggu'
        ? 'text-amber-700'
        : 'text-rose-700';
  return (
    <span className={`inline-flex items-center text-xs font-semibold whitespace-nowrap ${cls}`}>
      {status}
    </span>
  );
}

export function RoomStatusLabel({ status }: { status: Room['status'] }) {
  const cls = status === 'Aktif' ? 'text-emerald-700' : 'text-rose-700';
  return (
    <span className={`inline-flex items-center text-xs font-semibold whitespace-nowrap ${cls}`}>
      {status}
    </span>
  );
}

interface DailyTimelineProps {
  rooms: Room[];
  dayBookings: Booking[];
  dateStr: string;
  onQuickBook: (prefill: BookingModalPrefill) => void;
  onOpenDetail: (id: string) => void;
}

export function DailyTimeline({
  rooms,
  dayBookings,
  dateStr,
  onQuickBook,
  onOpenDetail,
}: DailyTimelineProps) {
  const hours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

  return (
    <div className="card-3d rounded-2xl overflow-hidden">
      <div className="md:hidden px-3 py-1.5 bg-slate-50/90 border-b border-slate-200 text-[11px] font-medium text-slate-500">
        Leret ke kiri/kanan untuk lihat semua waktu
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] border-collapse table-fixed text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="w-[132px] sm:w-[175px] md:w-[220px] text-left px-2.5 sm:px-3 py-2.5 font-semibold text-slate-700 border-r border-slate-200 sticky left-0 z-30 bg-slate-50">
                Bilik (Kod / Blok)
              </th>
              {hours.map((h) => (
                <th
                  key={h}
                  className="py-2.5 px-1 text-center font-mono font-semibold text-slate-600 border-r border-slate-200 last:border-r-0 tabular-nums"
                >
                  {pad2(h)}:00
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rooms.map((r) => {
              const isMaint = r.status === 'Penyelenggaraan';
              const rb = dayBookings.filter((b) => b.Room === r.title);
              const drawn = new Set<string>();

              return (
                <tr key={r.code} className="border-b border-slate-100 last:border-b-0">
                  <td className="w-[132px] sm:w-[175px] md:w-[220px] px-2.5 sm:px-3 py-2.5 bg-white border-r border-slate-200 sticky left-0 z-20 align-middle">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span className="font-mono text-[11px] font-semibold text-slate-500 shrink-0">
                        {r.code}
                      </span>
                      <span className="font-semibold text-slate-900 truncate">
                        {r.title}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {r.mainBlock}
                      {isMaint && (
                        <span className="text-rose-700 font-medium"> · Selenggara</span>
                      )}
                    </div>
                  </td>
                  {hours.map((h) => {
                    if (isMaint) {
                      return (
                        <td
                          key={h}
                          className="h-14 bg-slate-100 border-r border-slate-200 last:border-r-0 cursor-not-allowed"
                          title={r.maintNote || 'Penyelenggaraan'}
                        />
                      );
                    }
                    const cS = h * 60;
                    const cE = (h + 1) * 60;
                    const startsHere: Booking[] = [];
                    rb.forEach((b) => {
                      const bs = Math.max(toMin(b.StartTime), 480);
                      if (bs >= cS && bs < cE && !drawn.has(b.ID)) {
                        drawn.add(b.ID);
                        startsHere.push(b);
                      }
                    });

                    return (
                      <td
                        key={h}
                        onClick={() =>
                          onQuickBook({
                            room: r.title,
                            date: dateStr,
                            start: `${pad2(h)}:00`,
                            end: `${pad2(h + 1)}:00`,
                            mode: 'Daily',
                          })
                        }
                        className="h-14 relative border-r border-slate-200 last:border-r-0 hover:bg-emerald-50/70 transition-colors cursor-pointer p-0"
                        title={`Klik untuk tempah ${r.title} (${pad2(h)}:00–${pad2(h + 1)}:00)`}
                      >
                        {startsHere.map((b) => {
                          const bs = Math.max(toMin(b.StartTime), 480);
                          const be = Math.min(toMin(b.EndTime), 1080);
                          const leftPct = ((bs - cS) / 60) * 100;
                          const widthPct = ((be - bs) / 60) * 100;
                          const tone =
                            b.ApprovalStatus === 'Menunggu'
                              ? 'hatch-pending border border-dashed border-orange-400 text-orange-950'
                              : b.IsMine === 'Yes'
                                ? 'bg-amber-100 border border-amber-400 text-amber-950'
                                : 'bg-rose-100 border border-rose-400 text-rose-950';
                          return (
                            <button
                              key={b.ID}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenDetail(b.ID);
                              }}
                              style={{
                                left: `calc(${leftPct}% + 2px)`,
                                width: `calc(${widthPct}% - 4px)`,
                              }}
                              className={`absolute top-1.5 bottom-1.5 z-10 rounded-lg px-2 text-left flex flex-col justify-center overflow-hidden slot-3d ${tone}`}
                              title={`${b.ID} · ${b.StartTime}–${b.EndTime} · ${b.PIC} — ${b.Purpose}`}
                            >
                              <span className="text-[11px] font-bold truncate leading-tight">
                                {b.PIC || 'Tanpa Nama'}
                              </span>
                              <span className="text-[10px] truncate opacity-85 leading-tight">
                                <span className="font-mono mr-1">{b.StartTime}</span>
                                {b.Purpose}
                              </span>
                            </button>
                          );
                        })}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface WeeklyTimelineProps {
  rooms: Room[];
  weekBookings: Booking[];
  weekDates: string[];
  activeDate: string;
  onQuickBook: (prefill: BookingModalPrefill) => void;
  onOpenDetail: (id: string) => void;
}

export function WeeklyTimeline({
  rooms,
  weekBookings,
  weekDates,
  activeDate,
  onQuickBook,
  onOpenDetail,
}: WeeklyTimelineProps) {
  return (
    <div className="card-3d rounded-2xl overflow-hidden">
      <div className="md:hidden px-3 py-1.5 bg-slate-50/90 border-b border-slate-200 text-[11px] font-medium text-slate-500">
        Leret ke kiri/kanan untuk lihat hari minggu
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] border-collapse table-fixed text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="w-[132px] sm:w-[175px] md:w-[220px] text-left px-2.5 sm:px-3 py-2.5 font-semibold text-slate-700 border-r border-slate-200 sticky left-0 z-30 bg-slate-50">
                Bilik (Kod / Blok)
              </th>
              {weekDates.map((d) => {
                const dt = parseYMD(d);
                const isActive = d === activeDate;
                return (
                  <th
                    key={d}
                    className={`py-2 px-1.5 text-center border-r border-slate-200 last:border-r-0 ${
                      isActive ? 'bg-violet-50 text-violet-800' : 'text-slate-700'
                    }`}
                  >
                    <div className="font-semibold">{dt ? DAY_SHORT[dt.getDay()] : ''}</div>
                    <div className="text-[11px] font-normal font-mono opacity-80 tabular-nums">
                      {dt ? `${dt.getDate()} ${MONTH_SHORT[dt.getMonth()]}` : d}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rooms.map((r) => {
              const isMaint = r.status === 'Penyelenggaraan';
              return (
                <tr key={r.code} className="border-b border-slate-100 last:border-b-0">
                  <td className="w-[132px] sm:w-[175px] md:w-[220px] px-2.5 sm:px-3 py-2.5 bg-white border-r border-slate-200 sticky left-0 z-20 align-top">
                    <div className="flex items-baseline gap-1.5 min-w-0">
                      <span className="font-mono text-[11px] font-semibold text-slate-500 shrink-0">
                        {r.code}
                      </span>
                      <span className="font-semibold text-slate-900 truncate">
                        {r.title}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {r.mainBlock}
                    </div>
                  </td>
                  {weekDates.map((d) => {
                    if (isMaint) {
                      return (
                        <td
                          key={d}
                          className="bg-slate-100 border-r border-slate-200 last:border-r-0 cursor-not-allowed"
                        />
                      );
                    }
                    const list = weekBookings
                      .filter((b) => b.Room === r.title && b.Date === d)
                      .sort((a, b) => toMin(a.StartTime) - toMin(b.StartTime));

                    return (
                      <td
                        key={d}
                        onClick={() =>
                          onQuickBook({
                            room: r.title,
                            date: d,
                            start: '08:00',
                            end: '09:00',
                            mode: 'Weekly',
                          })
                        }
                        className="p-1.5 align-top border-r border-slate-200 last:border-r-0 min-h-[64px] hover:bg-violet-50/70 transition-colors cursor-pointer"
                      >
                        {list.length > 0 ? (
                          <div className="flex flex-col gap-1">
                            {list.map((b) => {
                              const tone =
                                b.ApprovalStatus === 'Menunggu'
                                  ? 'bg-orange-50 border border-dashed border-orange-300 text-orange-950'
                                  : b.IsMine === 'Yes'
                                    ? 'bg-amber-50 border border-amber-300 text-amber-950'
                                    : 'bg-rose-50 border border-rose-300 text-rose-950';
                              return (
                                <button
                                  key={b.ID}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenDetail(b.ID);
                                  }}
                                  className={`w-full text-left rounded-md px-2 py-1 text-[11px] slot-3d ${tone}`}
                                  title={`${b.StartTime}–${b.EndTime} · ${b.PIC} — ${b.Purpose}`}
                                >
                                  <div className="font-bold truncate leading-tight">
                                    {b.PIC || 'Tanpa Nama'}
                                  </div>
                                  <div className="text-[10px] opacity-80 font-mono truncate leading-tight">
                                    {b.StartTime}–{b.EndTime}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400 text-center py-3 select-none">
                            + Weekly
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
