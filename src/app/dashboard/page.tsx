import { Suspense } from "react";
import { redirect } from "next/navigation";
import { InvestorDashboard } from "@/components/investor-dashboard";
import { DashboardSkeleton } from "@/components/skeleton";
import { getSession } from "@/lib/auth";
import { parseDateRange, parseMonthParam, rangeQuery } from "@/lib/dates";
import {
  getCapitalRows,
  getInvestorChart,
  getInvestorSnapshots,
  getMonthDailyPnl,
  getPeriodTotals,
  getPnlAllocationRows,
  getPoolChart,
} from "@/lib/queries";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ preset?: string; from?: string; to?: string; view?: string; month?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const params = await searchParams;
  const range = parseDateRange(params);
  const month = parseMonthParam(params.month);
  const [
    { poolBalance, investors },
    myTotals,
    poolTotals,
    myChart,
    poolChart,
    myCapital,
    myAllocations,
    poolCapital,
    poolAllocations,
    myDaily,
    poolDaily,
  ] = await Promise.all([
    getInvestorSnapshots(),
    getPeriodTotals(range, session.id),
    getPeriodTotals(range),
    getInvestorChart(session.id, range),
    getPoolChart(range),
    getCapitalRows(range, session.id),
    getPnlAllocationRows(range, session.id),
    getCapitalRows(range),
    getPnlAllocationRows(range),
    getMonthDailyPnl(month.year, month.month, session.id),
    getMonthDailyPnl(month.year, month.month),
  ]);

  const me = investors.find((investor) => investor.id === session.id);
  if (!me) redirect("/login");

  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <InvestorDashboard
        me={me}
        poolBalance={poolBalance}
        investors={investors}
        myDeposits={myTotals.deposits}
        myWithdrawals={myTotals.withdrawals}
        myPnl={myTotals.pnl}
        poolDeposits={poolTotals.deposits}
        poolWithdrawals={poolTotals.withdrawals}
        poolPnl={poolTotals.pnl}
        myChart={myChart}
        poolChart={poolChart}
        myCapital={myCapital}
        myAllocations={myAllocations}
        poolCapital={poolCapital}
        poolAllocations={poolAllocations}
        exportQuery={rangeQuery(range)}
        month={month}
        myDaily={myDaily}
        poolDaily={poolDaily}
      />
    </Suspense>
  );
}
