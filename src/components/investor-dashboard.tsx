"use client";

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { DateFilterBar } from "@/components/date-filter-bar";
import { KpiCard } from "@/components/kpi-card";
import { PnlCalendarCard } from "@/components/pnl-calendar-card";
import { PnlChart } from "@/components/pnl-chart";
import type { DailyPnl } from "@/lib/calendar";
import { formatDisplayDate } from "@/lib/dates";
import { formatINR, formatINRSigned, formatPct } from "@/lib/format";
import type { ChartPoint, InvestorSnapshot } from "@/lib/queries";

export function InvestorDashboard({
  me,
  poolBalance,
  investors,
  myDeposits,
  myWithdrawals,
  myPnl,
  poolDeposits,
  poolWithdrawals,
  poolPnl,
  myChart,
  poolChart,
  myCapital,
  myAllocations,
  poolCapital,
  poolAllocations,
  exportQuery,
  month,
  myDaily,
  poolDaily,
}: {
  me: InvestorSnapshot;
  poolBalance: number;
  investors: InvestorSnapshot[];
  myDeposits: number;
  myWithdrawals: number;
  myPnl: number;
  poolDeposits: number;
  poolWithdrawals: number;
  poolPnl: number;
  myChart: ChartPoint[];
  poolChart: ChartPoint[];
  myCapital: {
    id: string;
    type: "DEPOSIT" | "WITHDRAWAL";
    amount: number;
    balanceAfter: number;
    transactionDate: string;
    notes: string | null;
  }[];
  myAllocations: {
    id: string;
    allocatedPnl: number;
    sharePct: number;
    balanceAfter: number;
    entryDate: string;
  }[];
  poolCapital: {
    id: string;
    investorName: string;
    type: "DEPOSIT" | "WITHDRAWAL";
    amount: number;
    transactionDate: string;
  }[];
  poolAllocations: {
    id: string;
    investorName: string;
    allocatedPnl: number;
    sharePct: number;
    entryDate: string;
  }[];
  exportQuery: string;
  month: { year: number; month: number; key: string };
  myDaily: DailyPnl[];
  poolDaily: DailyPnl[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const view = searchParams.get("view") === "pool" ? "pool" : "me";

  const ledger = useMemo(() => {
    if (view === "pool") {
      return [
        ...poolCapital.map((row) => ({
          id: row.id,
          date: row.transactionDate,
          title: `${row.investorName} · ${row.type}`,
          amount: row.type === "DEPOSIT" ? row.amount : -row.amount,
        })),
        ...poolAllocations.map((row) => ({
          id: row.id,
          date: row.entryDate,
          title: `${row.investorName} · P&L ${formatPct(row.sharePct)}`,
          amount: row.allocatedPnl,
        })),
      ].sort((a, b) => +new Date(b.date) - +new Date(a.date));
    }

    return [
      ...myCapital.map((row) => ({
        id: row.id,
        date: row.transactionDate,
        title: row.type,
        amount: row.type === "DEPOSIT" ? row.amount : -row.amount,
      })),
      ...myAllocations.map((row) => ({
        id: row.id,
        date: row.entryDate,
        title: `P&L allocation · ${formatPct(row.sharePct)}`,
        amount: row.allocatedPnl,
      })),
    ].sort((a, b) => +new Date(b.date) - +new Date(a.date));
  }, [myAllocations, myCapital, poolAllocations, poolCapital, view]);

  function setView(next: "me" | "pool") {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "pool") params.set("view", "pool");
    else params.delete("view");
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div>
      <PnlCalendarCard
        year={month.year}
        month={month.month}
        monthKey={month.key}
        daily={view === "pool" ? poolDaily : myDaily}
        poolBalance={view === "pool" ? poolBalance : me.currentBalance}
        investorCount={investors.length}
        subtitle={view === "pool" ? "Total pool" : me.fullName}
      />

      <div className="mt-5 mb-4 inline-flex rounded-full border border-border bg-surface p-1">
        <button
          type="button"
          onClick={() => setView("me")}
          className={`rounded-full px-4 py-1.5 text-sm ${view === "me" ? "bg-accent text-white" : "text-muted"}`}
        >
          My Account
        </button>
        <button
          type="button"
          onClick={() => setView("pool")}
          className={`rounded-full px-4 py-1.5 text-sm ${view === "pool" ? "bg-accent text-white" : "text-muted"}`}
        >
          All Users / Total Pool
        </button>
      </div>

      <DateFilterBar
        personalExportHref={`/api/export/personal?${exportQuery}`}
        poolExportHref={`/api/export/pool?${exportQuery}`}
      />

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-3 md:grid-cols-2 xl:grid-cols-4"
      >
        {view === "me" ? (
          <>
            <KpiCard label="My Balance" value={me.currentBalance} />
            <KpiCard
              label="My Share"
              value={me.sharePct}
              display={formatPct(me.sharePct)}
              hint="Current pool ownership"
            />
            <KpiCard label="Period P&L" value={myPnl} signed />
            <KpiCard label="Period Deposits" value={myDeposits} />
          </>
        ) : (
          <>
            <KpiCard label="Pool Balance" value={poolBalance} hint={`${investors.length} investors`} />
            <KpiCard label="Period P&L" value={poolPnl} signed />
            <KpiCard label="Period Deposits" value={poolDeposits} />
            <KpiCard label="Period Withdrawals" value={poolWithdrawals} />
          </>
        )}
      </motion.div>

      {view === "me" ? (
        <p className="mt-3 text-sm text-muted">
          Current share {formatPct(me.sharePct)} · Withdrawals this period {formatINR(myWithdrawals)}
        </p>
      ) : null}

      <section className="mt-5">
        <h2 className="mb-3 text-sm font-medium text-muted">
          {view === "me" ? "My growth" : "Pool growth"}
        </h2>
        <PnlChart data={view === "me" ? myChart : poolChart} />
      </section>

      {view === "pool" ? (
        <section className="mt-6 overflow-hidden rounded-2xl border border-border">
          <div className="border-b border-border px-4 py-3 text-sm font-medium">Transparent investor breakdown</div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-surface text-xs text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Investor</th>
                  <th className="px-4 py-3 font-medium">Balance</th>
                  <th className="px-4 py-3 font-medium">Share</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {investors.map((investor) => (
                  <tr key={investor.id} className="border-t border-border">
                    <td className="px-4 py-3">
                      {investor.fullName}
                      {investor.role === "ADMIN" ? " · Admin" : ""}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{formatINR(investor.currentBalance)}</td>
                    <td className="px-4 py-3 tabular-nums">{formatPct(investor.sharePct)}</td>
                    <td className="px-4 py-3">{investor.isActive ? "Active" : "Inactive"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <section className="mt-6 overflow-hidden rounded-2xl border border-border">
        <div className="border-b border-border px-4 py-3 text-sm font-medium">Chronological ledger</div>
        <div className="divide-y divide-border">
          {ledger.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted">No ledger entries in this date range.</p>
          ) : (
            ledger.map((row) => (
              <div key={row.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <div>
                  <p>{row.title}</p>
                  <p className="text-xs text-muted">{formatDisplayDate(row.date)}</p>
                </div>
                <p className={`tabular-nums ${row.amount >= 0 ? "text-profit" : "text-loss"}`}>
                  {formatINRSigned(row.amount)}
                </p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
