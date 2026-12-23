import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { parseDateRange } from "@/lib/dates";
import { buildPoolWorkbook, workbookToBuffer } from "@/lib/excel";
import {
  getCapitalRows,
  getInvestorSnapshots,
  getPeriodTotals,
  getPnlEntries,
} from "@/lib/queries";

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }

  const range = parseDateRange({
    preset: request.nextUrl.searchParams.get("preset") ?? undefined,
    from: request.nextUrl.searchParams.get("from") ?? undefined,
    to: request.nextUrl.searchParams.get("to") ?? undefined,
  });

  const [{ poolBalance, investors }, totals, capital, entries] = await Promise.all([
    getInvestorSnapshots(),
    getPeriodTotals(range),
    getCapitalRows(range),
    getPnlEntries(range),
  ]);

  const workbook = buildPoolWorkbook({
    range,
    poolBalance,
    deposits: totals.deposits,
    withdrawals: totals.withdrawals,
    pnl: totals.pnl,
    investors,
    capital,
    entries,
  });

  const filename = `LedgerX_Total_Pool_${range.fromLabel}_to_${range.toLabel}.xlsx`;

  return new Response(new Uint8Array(await workbookToBuffer(workbook)), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
