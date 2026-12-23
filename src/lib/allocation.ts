import { Prisma } from "@/generated/prisma/client";
import { HUNDRED, roundMoney, roundPct, toDecimal, ZERO } from "@/lib/money";

export type AllocationInvestor = {
  id: string;
  fullName: string;
  currentBalance: Prisma.Decimal | string | number;
};

export type AllocationPreviewRow = {
  investorId: string;
  fullName: string;
  balanceBefore: Prisma.Decimal;
  sharePct: Prisma.Decimal;
  allocatedPnl: Prisma.Decimal;
  balanceAfter: Prisma.Decimal;
};

export function allocatePnl(
  investors: AllocationInvestor[],
  totalPnlInput: Prisma.Decimal | string | number,
): {
  poolBalanceBefore: Prisma.Decimal;
  poolBalanceAfter: Prisma.Decimal;
  totalPnl: Prisma.Decimal;
  rows: AllocationPreviewRow[];
} {
  const totalPnl = roundMoney(totalPnlInput);
  const prepared = investors.map((investor) => ({
    id: investor.id,
    fullName: investor.fullName,
    balanceBefore: roundMoney(investor.currentBalance),
  }));

  const poolBalanceBefore = prepared.reduce(
    (sum, investor) => sum.plus(investor.balanceBefore),
    ZERO,
  );

  if (poolBalanceBefore.lte(0)) {
    throw new Error("P&L can only be recorded when the pool balance is greater than zero.");
  }

  if (poolBalanceBefore.plus(totalPnl).lt(0)) {
    throw new Error("This loss is larger than the current pool balance.");
  }

  const rows: AllocationPreviewRow[] = prepared.map((investor) => {
    const sharePct = investor.balanceBefore.lte(0)
      ? ZERO
      : roundPct(investor.balanceBefore.div(poolBalanceBefore).mul(HUNDRED));
    const allocatedPnl = investor.balanceBefore.lte(0)
      ? ZERO
      : roundMoney(totalPnl.mul(investor.balanceBefore).div(poolBalanceBefore));

    return {
      investorId: investor.id,
      fullName: investor.fullName,
      balanceBefore: investor.balanceBefore,
      sharePct,
      allocatedPnl,
      balanceAfter: roundMoney(investor.balanceBefore.plus(allocatedPnl)),
    };
  });

  const allocatedSum = rows.reduce((sum, row) => sum.plus(row.allocatedPnl), ZERO);
  const remainder = roundMoney(totalPnl.minus(allocatedSum));

  if (!remainder.eq(0) && rows.length > 0) {
    const largest = rows.reduce((current, row) => {
      if (row.balanceBefore.gt(current.balanceBefore)) {
        return row;
      }
      if (row.balanceBefore.eq(current.balanceBefore) && row.investorId < current.investorId) {
        return row;
      }
      return current;
    });

    largest.allocatedPnl = roundMoney(largest.allocatedPnl.plus(remainder));
    largest.balanceAfter = roundMoney(largest.balanceBefore.plus(largest.allocatedPnl));
  }

  const finalSum = rows.reduce((sum, row) => sum.plus(row.allocatedPnl), ZERO);
  if (!finalSum.eq(totalPnl)) {
    throw new Error("P&L allocation remainder could not be reconciled.");
  }

  return {
    poolBalanceBefore,
    poolBalanceAfter: roundMoney(poolBalanceBefore.plus(totalPnl)),
    totalPnl,
    rows,
  };
}

export function serializeAllocation(result: ReturnType<typeof allocatePnl>) {
  return {
    poolBalanceBefore: Number(result.poolBalanceBefore.toFixed(2)),
    poolBalanceAfter: Number(result.poolBalanceAfter.toFixed(2)),
    totalPnl: Number(result.totalPnl.toFixed(2)),
    rows: result.rows.map((row) => ({
      investorId: row.investorId,
      fullName: row.fullName,
      balanceBefore: Number(row.balanceBefore.toFixed(2)),
      sharePct: Number(row.sharePct.toFixed(6)),
      allocatedPnl: Number(row.allocatedPnl.toFixed(2)),
      balanceAfter: Number(row.balanceAfter.toFixed(2)),
    })),
  };
}

export function parseAmount(value: string | number): Prisma.Decimal {
  const amount = toDecimal(value);
  if (!amount.isFinite()) {
    throw new Error("Enter a valid amount.");
  }
  return roundMoney(amount);
}
