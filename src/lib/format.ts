const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export type CurrencyInput = number | string | { toString(): string } | null | undefined;

export function toCurrencyNumber(value: CurrencyInput): number {
  if (value === null || value === undefined || value === "") {
    return 0;
  }

  const amount = typeof value === "number" ? value : Number(value.toString());
  return Number.isFinite(amount) ? amount : 0;
}

/** Formats a value as Indian Rupees, e.g. ₹1,50,000.00 */
export function formatINR(value: CurrencyInput): string {
  return INR_FORMATTER.format(toCurrencyNumber(value));
}

export function formatPct(value: CurrencyInput): string {
  return `${toCurrencyNumber(value).toFixed(2)}%`;
}

export function pnlTone(value: CurrencyInput): "profit" | "loss" | "neutral" {
  const amount = toCurrencyNumber(value);
  if (amount > 0) return "profit";
  if (amount < 0) return "loss";
  return "neutral";
}

export function formatINRCompact(value: CurrencyInput): string {
  const amount = toCurrencyNumber(value);
  const abs = Math.abs(amount);
  const sign = amount > 0 ? "+" : amount < 0 ? "-" : "";

  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)}L`;
  }

  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(2)}K`;
  }

  return formatINRSigned(amount);
}

/** Formats a signed P&L amount, e.g. +₹1,250.00 or -₹80.50 */
export function formatINRSigned(value: CurrencyInput): string {
  const amount = toCurrencyNumber(value);
  const formatted = formatINR(Math.abs(amount));

  if (amount > 0) {
    return `+${formatted}`;
  }

  if (amount < 0) {
    return `-${formatted}`;
  }

  return formatted;
}
