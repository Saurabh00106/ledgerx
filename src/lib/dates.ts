export const APP_TIMEZONE = "Asia/Kolkata";

export type DatePreset = "all" | "today" | "7d" | "month" | "custom";

export type DateRange = {
  preset: DatePreset;
  from: Date | null;
  to: Date | null;
  fromLabel: string;
  toLabel: string;
};

function zonedParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const lookup = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    year: lookup.year,
    month: lookup.month,
    day: lookup.day,
  };
}

export function formatDateInput(date: Date): string {
  const { year, month, day } = zonedParts(date);
  return `${year}-${month}-${day}`;
}

export function parseMonthParam(value?: string) {
  const today = formatDateInput(new Date());
  const fallback = today.slice(0, 7);
  const key = value && /^\d{4}-\d{2}$/.test(value) ? value : fallback;
  const [year, month] = key.split("-").map(Number);
  return { year, month, key };
}

export function shiftMonth(key: string, delta: number) {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function monthBounds(year: number, month: number) {
  const fromLabel = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const toLabel = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return {
    from: new Date(`${fromLabel}T00:00:00.000+05:30`),
    to: new Date(`${toLabel}T23:59:59.999+05:30`),
    fromLabel,
    toLabel,
    lastDay,
  };
}

export function monthTitle(year: number, month: number) {
  return new Intl.DateTimeFormat("en-US", { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, 1)),
  );
}

export function formatDisplayDate(date: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: APP_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function formatDisplayDateTime(date: Date | string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: APP_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

function startOfIstDay(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00.000+05:30`);
}

function endOfIstDay(isoDate: string): Date {
  return new Date(`${isoDate}T23:59:59.999+05:30`);
}

function addDays(isoDate: string, days: number): string {
  const date = startOfIstDay(isoDate);
  date.setUTCDate(date.getUTCDate() + days);
  return formatDateInput(date);
}

export function parseDateRange(params: {
  preset?: string;
  from?: string;
  to?: string;
}): DateRange {
  const today = formatDateInput(new Date());
  const preset = (params.preset as DatePreset) || "all";

  if (preset === "today") {
    return {
      preset,
      from: startOfIstDay(today),
      to: endOfIstDay(today),
      fromLabel: today,
      toLabel: today,
    };
  }

  if (preset === "7d") {
    const fromLabel = addDays(today, -6);
    return {
      preset,
      from: startOfIstDay(fromLabel),
      to: endOfIstDay(today),
      fromLabel,
      toLabel: today,
    };
  }

  if (preset === "month") {
    const fromLabel = `${today.slice(0, 8)}01`;
    return {
      preset,
      from: startOfIstDay(fromLabel),
      to: endOfIstDay(today),
      fromLabel,
      toLabel: today,
    };
  }

  if (preset === "custom" && params.from && params.to) {
    const fromLabel = params.from <= params.to ? params.from : params.to;
    const toLabel = params.from <= params.to ? params.to : params.from;
    return {
      preset,
      from: startOfIstDay(fromLabel),
      to: endOfIstDay(toLabel),
      fromLabel,
      toLabel,
    };
  }

  return {
    preset: "all",
    from: null,
    to: null,
    fromLabel: "all",
    toLabel: today,
  };
}

export function dateFilterWhere(range: DateRange) {
  if (!range.from || !range.to) {
    return {};
  }

  return {
    gte: range.from,
    lte: range.to,
  };
}

export function rangeQuery(range: DateRange): string {
  const params = new URLSearchParams();
  params.set("preset", range.preset);
  if (range.preset === "custom") {
    params.set("from", range.fromLabel);
    params.set("to", range.toLabel);
  }
  return params.toString();
}
