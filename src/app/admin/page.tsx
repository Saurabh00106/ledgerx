import { Suspense } from "react";
import { AdminDashboard } from "@/components/admin-dashboard";
import { DashboardSkeleton } from "@/components/skeleton";
import { parseDateRange, parseMonthParam, rangeQuery } from "@/lib/dates";
import {
  getAdminAccount,
  getCapitalRows,
  getInvestorSnapshots,
  getMonthDailyPnl,
  getPeriodTotals,
  getPnlAllocationRows,
  getPoolChart,
} from "@/lib/queries";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ preset?: string; from?: string; to?: string; month?: string }>;
}) {
  const params = await searchParams;
  const range = parseDateRange(params);
  const month = parseMonthParam(params.month);
  const [{ poolBalance, investors }, totals, chart, capital, allocations, daily, adminAccount] = await Promise.all([
    getInvestorSnapshots(),
    getPeriodTotals(range),
    getPoolChart(range),
    getCapitalRows(range),
    getPnlAllocationRows(range),
    getMonthDailyPnl(month.year, month.month),
    getAdminAccount(),
  ]);

  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AdminDashboard
        poolBalance={poolBalance}
        deposits={totals.deposits}
        withdrawals={totals.withdrawals}
        pnl={totals.pnl}
        investors={investors}
        chart={chart}
        capital={capital}
        allocations={allocations}
        exportQuery={rangeQuery(range)}
        month={month}
        daily={daily}
        adminAccount={adminAccount}
      />
    </Suspense>
  );
}
