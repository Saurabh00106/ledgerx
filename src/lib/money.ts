import { Prisma } from "@/generated/prisma/client";

export const ZERO = new Prisma.Decimal(0);
export const HUNDRED = new Prisma.Decimal(100);

export function toDecimal(value: Prisma.Decimal | string | number): Prisma.Decimal {
  return value instanceof Prisma.Decimal ? value : new Prisma.Decimal(value);
}

export function roundMoney(value: Prisma.Decimal | string | number): Prisma.Decimal {
  return toDecimal(value).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

export function roundPct(value: Prisma.Decimal | string | number): Prisma.Decimal {
  return toDecimal(value).toDecimalPlaces(6, Prisma.Decimal.ROUND_HALF_UP);
}

export function decimalToNumber(value: Prisma.Decimal | string | number | null | undefined): number {
  if (value === null || value === undefined) {
    return 0;
  }

  return Number(toDecimal(value).toFixed(2));
}

export function pctToNumber(value: Prisma.Decimal | string | number | null | undefined): number {
  if (value === null || value === undefined) {
    return 0;
  }

  return Number(toDecimal(value).toFixed(6));
}
