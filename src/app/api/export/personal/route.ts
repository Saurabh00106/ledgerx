import { NextRequest } from "next/server";
import { getSession } from "@/lib/auth";
import { parseDateRange } from "@/lib/dates";
import {
  buildPersonalWorkbook,
  safeFilePart,
  workbookToBuffer,
} from "@/lib/excel";
import { getInvestorSnapshots, getPeriodTotals } from "@/lib/queries";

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

  const investorId =
    session.role === "ADMIN"
      ? request.nextUrl.searchParams.get("investorId") ?? session.id
      : session.id;

  if (!investorId) {
    return new Response("Investor is required", { status: 400 });
  }

  if (session.role !== "ADMIN" && investorId !== session.id) {
    return new Response("Forbidden", { status: 403 });
  }

  const [{ investors }, totals] = await Promise.all([
    getInvestorSnapshots(),
    getPeriodTotals(range, investorId),
  ]);
  const investor = investors.find((item) => item.id === investorId);
  if (!investor) {
    return new Response("Investor not found", { status: 404 });
  }

  const workbook = buildPersonalWorkbook({
    investor,
    range,
    deposits: totals.deposits,
    withdrawals: totals.withdrawals,
    pnl: totals.pnl,
    capital: totals.capital,
    allocations: totals.allocations,
  });

  const filename = `${safeFilePart(investor.fullName)}_LedgerX_${range.fromLabel}_to_${range.toLabel}.xlsx`;

  return new Response(new Uint8Array(await workbookToBuffer(workbook)), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
