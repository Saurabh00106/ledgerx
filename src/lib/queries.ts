import { prisma } from "@/lib/prisma";
import { dateFilterWhere, formatDateInput, monthBounds, type DateRange } from "@/lib/dates";
import { decimalToNumber, pctToNumber } from "@/lib/money";
import type { DailyPnl } from "@/lib/calendar";

export type InvestorSnapshot = {
  id: string;
  fullName: string;
  mobile: string;
  role: "ADMIN" | "INVESTOR";
  currentBalance: number;
  sharePct: number;
  isActive: boolean;
  createdAt: string;
};

export type AccountSnapshot = {
  id: string;
  fullName: string;
  mobile: string;
  role: "ADMIN" | "INVESTOR";
  isActive: boolean;
};

export type CapitalRow = {
  id: string;
  investorId: string;
  investorName: string;
  type: "DEPOSIT" | "WITHDRAWAL";
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  notes: string | null;
  transactionDate: string;
};

export type PnlAllocationRow = {
  id: string;
  pnlEntryId: string;
  investorId: string;
  investorName: string;
  balanceBefore: number;
  sharePct: number;
  allocatedPnl: number;
  balanceAfter: number;
  entryDate: string;
  notes: string | null;
  totalPnl: number;
};

export type ChartPoint = {
  date: string;
  pnl: number;
  cumulative: number;
  balance: number;
};

function withShare(investors: { currentBalance: Parameters<typeof decimalToNumber>[0] }[]) {
  const pool = investors.reduce((sum, investor) => sum + decimalToNumber(investor.currentBalance), 0);
  return pool;
}

export async function getAdminAccount(): Promise<AccountSnapshot | null> {
  const admin = await prisma.user.findFirst({
    where: { role: "ADMIN" },
    orderBy: { createdAt: "asc" },
  });

  if (!admin) {
    return null;
  }

  return {
    id: admin.id,
    fullName: admin.fullName,
    mobile: admin.mobile,
    role: admin.role,
    isActive: admin.isActive,
  };
}

export async function getAccountDirectory(): Promise<InvestorSnapshot[]> {
  const { investors } = await getInvestorSnapshots();
  return investors;
}

export async function getInvestorSnapshots(): Promise<{
  poolBalance: number;
  investors: InvestorSnapshot[];
}> {
  const investors = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { fullName: "asc" }],
  });

  const poolBalance = withShare(investors);

  return {
    poolBalance,
    investors: investors.map((investor) => {
      const currentBalance = decimalToNumber(investor.currentBalance);
      return {
        id: investor.id,
        fullName: investor.fullName,
        mobile: investor.mobile,
        role: investor.role,
        currentBalance,
        sharePct: poolBalance > 0 ? (currentBalance / poolBalance) * 100 : 0,
        isActive: investor.isActive,
        createdAt: investor.createdAt.toISOString(),
      };
    }),
  };
}

export async function getCapitalRows(range: DateRange, investorId?: string): Promise<CapitalRow[]> {
  const rows = await prisma.capitalTransaction.findMany({
    where: {
      ...(investorId ? { investorId } : {}),
      ...(range.from && range.to ? { transactionDate: dateFilterWhere(range) } : {}),
    },
    include: { investor: { select: { fullName: true } } },
    orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    investorId: row.investorId,
    investorName: row.investor.fullName,
    type: row.type,
    amount: decimalToNumber(row.amount),
    balanceBefore: decimalToNumber(row.balanceBefore),
    balanceAfter: decimalToNumber(row.balanceAfter),
    notes: row.notes,
    transactionDate: row.transactionDate.toISOString(),
  }));
}

export async function getPnlAllocationRows(
  range: DateRange,
  investorId?: string,
): Promise<PnlAllocationRow[]> {
  const rows = await prisma.pnlAllocation.findMany({
    where: {
      ...(investorId ? { investorId } : {}),
      ...(range.from && range.to ? { pnlEntry: { entryDate: dateFilterWhere(range) } } : {}),
    },
    include: {
      investor: { select: { fullName: true } },
      pnlEntry: { select: { entryDate: true, notes: true, totalPnl: true } },
    },
    orderBy: [{ pnlEntry: { entryDate: "desc" } }, { createdAt: "desc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    pnlEntryId: row.pnlEntryId,
    investorId: row.investorId,
    investorName: row.investor.fullName,
    balanceBefore: decimalToNumber(row.balanceBefore),
    sharePct: pctToNumber(row.sharePct),
    allocatedPnl: decimalToNumber(row.allocatedPnl),
    balanceAfter: decimalToNumber(row.balanceAfter),
    entryDate: row.pnlEntry.entryDate.toISOString(),
    notes: row.pnlEntry.notes,
    totalPnl: decimalToNumber(row.pnlEntry.totalPnl),
  }));
}

export async function getPnlEntries(range: DateRange) {
  const entries = await prisma.pnlEntry.findMany({
    where: range.from && range.to ? { entryDate: dateFilterWhere(range) } : {},
    include: {
      allocations: {
        include: { investor: { select: { fullName: true } } },
        orderBy: { investor: { fullName: "asc" } },
      },
    },
    orderBy: [{ entryDate: "desc" }, { createdAt: "desc" }],
  });

  return entries.map((entry) => ({
    id: entry.id,
    totalPnl: decimalToNumber(entry.totalPnl),
    poolBalanceBefore: decimalToNumber(entry.poolBalanceBefore),
    poolBalanceAfter: decimalToNumber(entry.poolBalanceAfter),
    entryDate: entry.entryDate.toISOString(),
    notes: entry.notes,
    allocations: entry.allocations.map((allocation) => ({
      id: allocation.id,
      investorId: allocation.investorId,
      investorName: allocation.investor.fullName,
      balanceBefore: decimalToNumber(allocation.balanceBefore),
      sharePct: pctToNumber(allocation.sharePct),
      allocatedPnl: decimalToNumber(allocation.allocatedPnl),
      balanceAfter: decimalToNumber(allocation.balanceAfter),
    })),
  }));
}

export async function getPoolChart(range: DateRange): Promise<ChartPoint[]> {
  const entries = await prisma.pnlEntry.findMany({
    where: range.from && range.to ? { entryDate: dateFilterWhere(range) } : {},
    orderBy: [{ entryDate: "asc" }, { createdAt: "asc" }],
  });

  let cumulative = 0;
  return entries.map((entry) => {
    const pnl = decimalToNumber(entry.totalPnl);
    cumulative += pnl;
    return {
      date: entry.entryDate.toISOString(),
      pnl,
      cumulative,
      balance: decimalToNumber(entry.poolBalanceAfter),
    };
  });
}

export async function getInvestorChart(investorId: string, range: DateRange): Promise<ChartPoint[]> {
  const allocations = await prisma.pnlAllocation.findMany({
    where: {
      investorId,
      ...(range.from && range.to ? { pnlEntry: { entryDate: dateFilterWhere(range) } } : {}),
    },
    include: { pnlEntry: { select: { entryDate: true } } },
    orderBy: [{ pnlEntry: { entryDate: "asc" } }, { createdAt: "asc" }],
  });

  let cumulative = 0;
  return allocations.map((allocation) => {
    const pnl = decimalToNumber(allocation.allocatedPnl);
    cumulative += pnl;
    return {
      date: allocation.pnlEntry.entryDate.toISOString(),
      pnl,
      cumulative,
      balance: decimalToNumber(allocation.balanceAfter),
    };
  });
}

export async function getMonthDailyPnl(
  year: number,
  month: number,
  investorId?: string,
): Promise<DailyPnl[]> {
  const bounds = monthBounds(year, month);
  const totals = new Map<string, DailyPnl>();

  if (investorId) {
    const allocations = await prisma.pnlAllocation.findMany({
      where: {
        investorId,
        pnlEntry: { entryDate: { gte: bounds.from, lte: bounds.to } },
      },
      include: { pnlEntry: { select: { entryDate: true } } },
    });

    for (const allocation of allocations) {
      const date = formatDateInput(allocation.pnlEntry.entryDate);
      const current = totals.get(date) ?? { date, pnl: 0, count: 0 };
      current.pnl += decimalToNumber(allocation.allocatedPnl);
      current.count += 1;
      totals.set(date, current);
    }
  } else {
    const entries = await prisma.pnlEntry.findMany({
      where: { entryDate: { gte: bounds.from, lte: bounds.to } },
    });

    for (const entry of entries) {
      const date = formatDateInput(entry.entryDate);
      const current = totals.get(date) ?? { date, pnl: 0, count: 0 };
      current.pnl += decimalToNumber(entry.totalPnl);
      current.count += 1;
      totals.set(date, current);
    }
  }

  return [...totals.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export async function getPeriodTotals(range: DateRange, investorId?: string) {
  const [capital, allocations] = await Promise.all([
    getCapitalRows(range, investorId),
    getPnlAllocationRows(range, investorId),
  ]);

  const deposits = capital
    .filter((row) => row.type === "DEPOSIT")
    .reduce((sum, row) => sum + row.amount, 0);
  const withdrawals = capital
    .filter((row) => row.type === "WITHDRAWAL")
    .reduce((sum, row) => sum + row.amount, 0);
  const pnl = investorId
    ? allocations.reduce((sum, row) => sum + row.allocatedPnl, 0)
    : (await getPnlEntries(range)).reduce((sum, entry) => sum + entry.totalPnl, 0);

  return { deposits, withdrawals, pnl, capital, allocations };
}
