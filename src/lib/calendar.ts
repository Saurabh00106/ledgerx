import { APP_TIMEZONE } from "@/lib/dates";

export type DailyPnl = {
  date: string;
  pnl: number;
  count: number;
};

export type CalendarCell = {
  day: number;
  date: string;
  pnl: number;
  count: number;
  inMonth: boolean;
};

export type CalendarWeek = {
  days: Array<CalendarCell | null>;
  weeklyPnl: number;
  wins: number;
  losses: number;
};

function weekdayMon0(isoDate: string) {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: APP_TIMEZONE,
    weekday: "short",
  }).format(new Date(`${isoDate}T12:00:00+05:30`));

  return ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(weekday);
}

export function buildMonthCalendar(
  year: number,
  month: number,
  daily: DailyPnl[],
): {
  weeks: CalendarWeek[];
  monthlyPnl: number;
  entries: number;
  bestDay: DailyPnl | null;
  profitFactor: number | null;
} {
  const lookup = new Map(daily.map((row) => [row.date, row]));
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const weeks: CalendarWeek[] = [];
  let current: Array<CalendarCell | null> = [null, null, null, null, null];
  let weekendPnl = 0;
  let started = false;

  const pushWeek = () => {
    const weekdayPnl = current.reduce((sum, cell) => sum + (cell?.pnl ?? 0), 0);
    const wins = current.filter((cell) => (cell?.pnl ?? 0) > 0).length;
    const losses = current.filter((cell) => (cell?.pnl ?? 0) < 0).length;
    weeks.push({
      days: current,
      weeklyPnl: weekdayPnl + weekendPnl,
      wins,
      losses,
    });
    current = [null, null, null, null, null];
    weekendPnl = 0;
  };

  for (let day = 1; day <= lastDay; day += 1) {
    const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const row = lookup.get(date) ?? { date, pnl: 0, count: 0 };
    const weekday = weekdayMon0(date);

    if (weekday >= 5) {
      weekendPnl += row.pnl;
      continue;
    }

    if (started && weekday === 0) {
      pushWeek();
    }

    current[weekday] = {
      day,
      date,
      pnl: row.pnl,
      count: row.count,
      inMonth: true,
    };
    started = true;
  }

  if (started || weekendPnl !== 0) {
    pushWeek();
  }

  const monthlyPnl = daily.reduce((sum, row) => sum + row.pnl, 0);
  const entries = daily.reduce((sum, row) => sum + row.count, 0);
  const bestDay = daily.reduce<DailyPnl | null>((best, row) => {
    if (!best || row.pnl > best.pnl) return row;
    return best;
  }, null);
  const grossProfit = daily.filter((row) => row.pnl > 0).reduce((sum, row) => sum + row.pnl, 0);
  const grossLoss = Math.abs(daily.filter((row) => row.pnl < 0).reduce((sum, row) => sum + row.pnl, 0));

  return {
    weeks,
    monthlyPnl,
    entries,
    bestDay: bestDay && bestDay.pnl !== 0 ? bestDay : null,
    profitFactor: grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? grossProfit : null,
  };
}
