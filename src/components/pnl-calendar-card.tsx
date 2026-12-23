"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { buildMonthCalendar, type DailyPnl } from "@/lib/calendar";
import { monthTitle, shiftMonth } from "@/lib/dates";
import { formatINR, formatINRCompact, formatINRSigned } from "@/lib/format";

const WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI"];

export function PnlCalendarCard({
  year,
  month,
  monthKey,
  daily,
  poolBalance,
  investorCount,
  subtitle,
}: {
  year: number;
  month: number;
  monthKey: string;
  daily: DailyPnl[];
  poolBalance: number;
  investorCount: number;
  subtitle: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const calendar = buildMonthCalendar(year, month, daily);
  const monthName = monthTitle(year, month);
  const positive = calendar.monthlyPnl >= 0;

  function hrefFor(nextMonth: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("month", nextMonth);
    return `${pathname}?${params.toString()}`;
  }

  return (
    <section className="overflow-hidden rounded-[28px] border border-white/10 bg-[#070707] p-5 text-white shadow-[0_0_0_1px_rgb(255_255_255_/_0.03)] md:p-7">
      <div className="flex items-center justify-between text-[10px] tracking-[0.22em] text-zinc-500 uppercase">
        <div className="flex items-center gap-2 text-zinc-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          LedgerX
        </div>
        <span>Pool card · {monthKey}</span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3 text-[10px] tracking-[0.18em] text-zinc-500 uppercase">
        <span className="inline-flex items-center gap-1.5 text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Live
        </span>
        <span>Monthly</span>
        <span>Pooled capital</span>
        <span>
          {monthName} {year}
        </span>
        <span>Snapshot locked</span>
      </div>

      <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Link href={hrefFor(shiftMonth(monthKey, -1))} className="text-zinc-500 hover:text-white">
              ‹
            </Link>
            <h1 className="text-5xl font-semibold tracking-tight md:text-6xl">{monthName}</h1>
            <Link href={hrefFor(shiftMonth(monthKey, 1))} className="text-zinc-500 hover:text-white">
              ›
            </Link>
          </div>
          <p className="mt-2 text-xs tracking-[0.18em] text-zinc-500 uppercase">
            {year} · {subtitle}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] tracking-[0.2em] text-zinc-500 uppercase">Monthly P/L</p>
          <p className={`mt-1 font-mono text-4xl font-semibold tabular-nums md:text-5xl ${positive ? "text-emerald-400" : "text-red-500"}`}>
            {formatINRSigned(calendar.monthlyPnl)}
          </p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 border-y border-white/5 py-5 md:grid-cols-4">
        <Stat label="Entries" value={String(calendar.entries)} />
        <Stat label="Investors" value={String(investorCount)} />
        <Stat
          label="Profit factor"
          value={calendar.profitFactor === null ? "—" : calendar.profitFactor.toFixed(2)}
          accent
        />
        <Stat
          label="Best day"
          value={calendar.bestDay ? formatINRCompact(calendar.bestDay.pnl) : "₹0.00"}
          hint={calendar.bestDay ? calendar.bestDay.date.slice(8) : undefined}
          accent
        />
      </div>

      <div className="mt-5 grid grid-cols-[repeat(5,minmax(0,1fr))_72px] gap-2 text-[10px] tracking-[0.16em] text-zinc-500 uppercase">
        {WEEKDAYS.map((day) => (
          <div key={day}>{day}</div>
        ))}
        <div className="text-right text-emerald-400">Weekly P/L</div>
      </div>

      <div className="mt-2 space-y-2">
        {calendar.weeks.map((week, index) => (
          <div key={index} className="grid grid-cols-[repeat(5,minmax(0,1fr))_72px] gap-2">
            {week.days.map((cell, dayIndex) => (
              <DayCell key={dayIndex} cell={cell} />
            ))}
            <div className="flex flex-col items-end justify-center">
              <p className={`font-mono text-sm font-semibold tabular-nums ${week.weeklyPnl > 0 ? "text-emerald-400" : week.weeklyPnl < 0 ? "text-red-500" : "text-emerald-400"}`}>
                {formatINRCompact(week.weeklyPnl)}
              </p>
              <p className="text-[10px] text-zinc-600">
                {week.wins}W / {week.losses}L
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8">
        <p className="text-lg font-medium">
          Every balance verified. <span className="text-emerald-400">Every rupee attributed.</span>
        </p>
        <p className="mt-2 text-[11px] leading-5 text-zinc-600">
          Pool balance {formatINR(poolBalance)}. Allocations are immutable snapshots taken before each P&L entry.
          Past performance does not guarantee future results.
        </p>
      </div>
    </section>
  );
}

function Stat({
  label,
  value,
  hint,
  accent = false,
}: {
  label: string;
  value: string;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div>
      <p className="text-[10px] tracking-[0.18em] text-zinc-500 uppercase">{label}</p>
      <p className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${accent ? "text-emerald-400" : "text-white"}`}>
        {value}
        {hint ? <span className="ml-2 text-xs font-normal text-zinc-500">{hint}</span> : null}
      </p>
    </div>
  );
}

function DayCell({
  cell,
}: {
  cell: { day: number; pnl: number; count: number } | null;
}) {
  if (!cell) {
    return <div className="min-h-[78px] rounded-xl border border-white/5 bg-white/[0.015]" />;
  }

  const tone =
    cell.pnl > 0
      ? "border-emerald-500/30 bg-emerald-500/10"
      : cell.pnl < 0
        ? "border-red-500/30 bg-red-500/10"
        : "border-white/5 bg-white/[0.02]";

  return (
    <div className={`min-h-[78px] rounded-xl border p-2 ${tone}`}>
      <p className={`text-[11px] ${cell.pnl < 0 ? "text-red-400" : cell.pnl > 0 ? "text-emerald-400" : "text-zinc-500"}`}>
        {cell.day}
      </p>
      {cell.count > 0 ? (
        <>
          <p className={`mt-2 font-mono text-sm font-semibold tabular-nums ${cell.pnl < 0 ? "text-red-400" : "text-emerald-400"}`}>
            {formatINRCompact(cell.pnl)}
          </p>
          <p className="text-[10px] text-zinc-500">
            {cell.count} {cell.count === 1 ? "entry" : "entries"}
          </p>
        </>
      ) : null}
    </div>
  );
}
