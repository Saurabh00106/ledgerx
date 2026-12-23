"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDisplayDate } from "@/lib/dates";
import { formatINR, formatINRSigned } from "@/lib/format";
import type { ChartPoint } from "@/lib/queries";

export function PnlChart({ data }: { data: ChartPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="grid h-64 place-items-center rounded-2xl border border-border bg-surface text-sm text-muted">
        No P&L entries in this date range.
      </div>
    );
  }

  const chartData = data.map((point) => ({
    ...point,
    label: formatDisplayDate(point.date),
  }));

  return (
    <div className="h-72 rounded-2xl border border-border bg-surface p-3">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id="pnlFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#818cf8" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "#a1a1aa", fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis
            tick={{ fill: "#a1a1aa", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => formatINR(Number(value)).replace(".00", "")}
          />
          <Tooltip
            contentStyle={{
              background: "#111118",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 12,
            }}
            formatter={(value, name) => [
              name === "pnl" ? formatINRSigned(Number(value)) : formatINR(Number(value)),
              name === "pnl" ? "P&L" : name === "balance" ? "Balance" : "Cumulative P&L",
            ]}
          />
          <Area type="monotone" dataKey="balance" stroke="#818cf8" fill="url(#pnlFill)" strokeWidth={2} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
