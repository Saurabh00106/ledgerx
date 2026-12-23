import ExcelJS from "exceljs";
import { formatDisplayDate, type DateRange } from "@/lib/dates";
import { formatIndianMobile } from "@/lib/mobile";
import type {
  CapitalRow,
  InvestorSnapshot,
  PnlAllocationRow,
} from "@/lib/queries";

type ColumnKind = "text" | "date" | "money" | "pct" | "status" | "notes" | "center";

type SheetColumn = {
  header: string;
  key: string;
  kind: ColumnKind;
  minWidth?: number;
  maxWidth?: number;
};

const HEADER_FILL = "FF111111";
const HEADER_FONT = "FFFFFFFF";
const ALT_ROW_FILL = "FFF6F7F8";
const BORDER_COLOR = "FFD9DDE3";
const TEXT_COLOR = "FF1A1A1A";
const MUTED_COLOR = "FF5B616A";

const thinBorder: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: BORDER_COLOR } },
  left: { style: "thin", color: { argb: BORDER_COLOR } },
  bottom: { style: "thin", color: { argb: BORDER_COLOR } },
  right: { style: "thin", color: { argb: BORDER_COLOR } },
};

function alignmentFor(kind: ColumnKind): Partial<ExcelJS.Alignment> {
  if (kind === "money" || kind === "pct") {
    return { horizontal: "right", vertical: "middle" };
  }
  if (kind === "date" || kind === "status" || kind === "center") {
    return { horizontal: "center", vertical: "middle" };
  }
  if (kind === "notes") {
    return { horizontal: "left", vertical: "middle", wrapText: true };
  }
  return { horizontal: "left", vertical: "middle" };
}

function numberFormatFor(kind: ColumnKind) {
  if (kind === "money") {
    return '"₹"#,##,##0.00';
  }
  if (kind === "pct") {
    return '0.00"%"';
  }
  return undefined;
}

function cellText(value: string | number | null | undefined) {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "number") {
    return value.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  }
  return value;
}

function fitWidth(column: SheetColumn, values: Array<string | number | null>) {
  const longest = values.reduce<number>(
    (max, value) => Math.max(max, cellText(value).length),
    column.header.length,
  );
  const minWidth = column.minWidth ?? (column.kind === "notes" ? 24 : 12);
  const maxWidth = column.maxWidth ?? (column.kind === "notes" ? 42 : 28);
  return Math.min(Math.max(longest + 3, minWidth), maxWidth);
}

function styleHeaderRow(row: ExcelJS.Row, columns: SheetColumn[]) {
  row.height = 24;
  columns.forEach((column, index) => {
    const cell = row.getCell(index + 1);
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: HEADER_FONT } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_FILL } };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = thinBorder;
  });
}

function styleDataCell(cell: ExcelJS.Cell, kind: ColumnKind, alt: boolean) {
  cell.font = {
    name: "Calibri",
    size: 11,
    color: { argb: kind === "notes" ? MUTED_COLOR : TEXT_COLOR },
  };
  cell.alignment = alignmentFor(kind);
  cell.border = thinBorder;
  const format = numberFormatFor(kind);
  if (format) {
    cell.numFmt = format;
  }
  if (alt) {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ALT_ROW_FILL } };
  }
}

function addTableSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  columns: SheetColumn[],
  rows: Record<string, string | number | null>[],
) {
  const sheet = workbook.addWorksheet(name, {
    views: [{ state: "frozen", ySplit: 1, showGridLines: false }],
    pageSetup: {
      orientation: columns.length > 6 ? "landscape" : "portrait",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      paperSize: 9,
      horizontalCentered: true,
    },
    properties: { defaultRowHeight: 20 },
  });

  sheet.columns = columns.map((column) => ({
    header: column.header,
    key: column.key,
    width: column.minWidth ?? 14,
  }));

  styleHeaderRow(sheet.getRow(1), columns);

  rows.forEach((row, rowIndex) => {
    const excelRow = sheet.addRow(row);
    const notes = String(row.Notes ?? row.notes ?? "");
    excelRow.height = notes.length > 48 ? 32 : 20;
    columns.forEach((column, columnIndex) => {
      styleDataCell(excelRow.getCell(columnIndex + 1), column.kind, rowIndex % 2 === 1);
    });
  });

  columns.forEach((column, index) => {
    const values = rows.map((row) => row[column.key] ?? "");
    sheet.getColumn(index + 1).width = fitWidth(column, values);
    if (column.kind === "money") {
      sheet.getColumn(index + 1).width = Math.max(sheet.getColumn(index + 1).width ?? 16, 16);
    }
  });

  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: columns.length },
  };

  sheet.headerFooter.oddFooter = "LedgerX  |  Page &P of &N";
  return sheet;
}

function addSummarySheet(
  workbook: ExcelJS.Workbook,
  name: string,
  rows: { label: string; value: string | number; kind: ColumnKind }[],
) {
  return addTableSheet(
    workbook,
    name,
    [
      { header: "Field", key: "label", kind: "text", minWidth: 24, maxWidth: 28 },
      { header: "Value", key: "value", kind: "text", minWidth: 24, maxWidth: 40 },
    ],
    rows.map((row) => ({
      label: row.label,
      value: row.value,
    })),
  ).eachRow((row, rowNumber) => {
    if (rowNumber === 1) {
      return;
    }
    const kind = rows[rowNumber - 2]?.kind ?? "text";
    const valueCell = row.getCell(2);
    styleDataCell(valueCell, kind, rowNumber % 2 === 1);
    row.getCell(1).font = { name: "Calibri", size: 11, bold: true, color: { argb: TEXT_COLOR } };
    row.getCell(1).alignment = { horizontal: "left", vertical: "middle" };
  });
}

function createWorkbook() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "LedgerX";
  workbook.created = new Date();
  workbook.modified = new Date();
  return workbook;
}

export function buildPersonalWorkbook(input: {
  investor: InvestorSnapshot;
  range: DateRange;
  deposits: number;
  withdrawals: number;
  pnl: number;
  capital: CapitalRow[];
  allocations: PnlAllocationRow[];
}) {
  const workbook = createWorkbook();

  addSummarySheet(workbook, "Summary", [
    { label: "Investor", value: input.investor.fullName, kind: "text" },
    { label: "Mobile", value: formatIndianMobile(input.investor.mobile), kind: "text" },
    { label: "Date Range", value: `${input.range.fromLabel} to ${input.range.toLabel}`, kind: "text" },
    { label: "Current Balance", value: input.investor.currentBalance, kind: "money" },
    { label: "Current Share %", value: Number(input.investor.sharePct.toFixed(2)), kind: "pct" },
    { label: "Period Deposits", value: input.deposits, kind: "money" },
    { label: "Period Withdrawals", value: input.withdrawals, kind: "money" },
    { label: "Period P&L", value: input.pnl, kind: "money" },
  ]);

  addTableSheet(
    workbook,
    "Capital Transactions",
    [
      { header: "Date", key: "Date", kind: "date", minWidth: 16 },
      { header: "Type", key: "Type", kind: "center", minWidth: 14 },
      { header: "Amount", key: "Amount", kind: "money", minWidth: 16 },
      { header: "Balance Before", key: "Balance Before", kind: "money", minWidth: 18 },
      { header: "Balance After", key: "Balance After", kind: "money", minWidth: 18 },
      { header: "Notes", key: "Notes", kind: "notes", minWidth: 24, maxWidth: 42 },
    ],
    input.capital.map((row) => ({
      Date: formatDisplayDate(row.transactionDate),
      Type: row.type,
      Amount: row.amount,
      "Balance Before": row.balanceBefore,
      "Balance After": row.balanceAfter,
      Notes: row.notes,
    })),
  );

  addTableSheet(
    workbook,
    "P&L Allocations",
    [
      { header: "Date", key: "Date", kind: "date", minWidth: 16 },
      { header: "Balance Before", key: "Balance Before", kind: "money", minWidth: 18 },
      { header: "Share %", key: "Share %", kind: "pct", minWidth: 12 },
      { header: "Allocated P&L", key: "Allocated P&L", kind: "money", minWidth: 16 },
      { header: "Balance After", key: "Balance After", kind: "money", minWidth: 18 },
      { header: "Pool P&L", key: "Pool P&L", kind: "money", minWidth: 16 },
      { header: "Notes", key: "Notes", kind: "notes", minWidth: 24, maxWidth: 42 },
    ],
    input.allocations.map((row) => ({
      Date: formatDisplayDate(row.entryDate),
      "Balance Before": row.balanceBefore,
      "Share %": Number(row.sharePct.toFixed(2)),
      "Allocated P&L": row.allocatedPnl,
      "Balance After": row.balanceAfter,
      "Pool P&L": row.totalPnl,
      Notes: row.notes,
    })),
  );

  return workbook;
}

export function buildPoolWorkbook(input: {
  range: DateRange;
  poolBalance: number;
  deposits: number;
  withdrawals: number;
  pnl: number;
  investors: InvestorSnapshot[];
  capital: CapitalRow[];
  entries: Awaited<ReturnType<typeof import("@/lib/queries").getPnlEntries>>;
}) {
  const workbook = createWorkbook();

  addSummarySheet(workbook, "Pool Summary", [
    { label: "Date Range", value: `${input.range.fromLabel} to ${input.range.toLabel}`, kind: "text" },
    { label: "Current Pool Balance", value: input.poolBalance, kind: "money" },
    { label: "Investor Count", value: input.investors.length, kind: "center" },
    { label: "Period Deposits", value: input.deposits, kind: "money" },
    { label: "Period Withdrawals", value: input.withdrawals, kind: "money" },
    { label: "Period P&L", value: input.pnl, kind: "money" },
  ]);

  addTableSheet(
    workbook,
    "All Investors Snapshot",
    [
      { header: "Investor", key: "Investor", kind: "text", minWidth: 20 },
      { header: "Mobile", key: "Mobile", kind: "text", minWidth: 18 },
      { header: "Status", key: "Status", kind: "status", minWidth: 12 },
      { header: "Current Balance", key: "Current Balance", kind: "money", minWidth: 18 },
      { header: "Share %", key: "Share %", kind: "pct", minWidth: 12 },
    ],
    input.investors.map((investor) => ({
      Investor: investor.fullName,
      Mobile: formatIndianMobile(investor.mobile),
      Status: investor.isActive ? "Active" : "Inactive",
      "Current Balance": investor.currentBalance,
      "Share %": Number(investor.sharePct.toFixed(2)),
    })),
  );

  addTableSheet(
    workbook,
    "All Capital Transactions",
    [
      { header: "Date", key: "Date", kind: "date", minWidth: 16 },
      { header: "Investor", key: "Investor", kind: "text", minWidth: 20 },
      { header: "Type", key: "Type", kind: "center", minWidth: 14 },
      { header: "Amount", key: "Amount", kind: "money", minWidth: 16 },
      { header: "Balance Before", key: "Balance Before", kind: "money", minWidth: 18 },
      { header: "Balance After", key: "Balance After", kind: "money", minWidth: 18 },
      { header: "Notes", key: "Notes", kind: "notes", minWidth: 24, maxWidth: 42 },
    ],
    input.capital.map((row) => ({
      Date: formatDisplayDate(row.transactionDate),
      Investor: row.investorName,
      Type: row.type,
      Amount: row.amount,
      "Balance Before": row.balanceBefore,
      "Balance After": row.balanceAfter,
      Notes: row.notes,
    })),
  );

  addTableSheet(
    workbook,
    "All P&L Entries & Allocations",
    [
      { header: "Date", key: "Date", kind: "date", minWidth: 16 },
      { header: "Pool P&L", key: "Pool P&L", kind: "money", minWidth: 16 },
      { header: "Pool Before", key: "Pool Before", kind: "money", minWidth: 16 },
      { header: "Pool After", key: "Pool After", kind: "money", minWidth: 16 },
      { header: "Investor", key: "Investor", kind: "text", minWidth: 20 },
      { header: "Balance Before", key: "Balance Before", kind: "money", minWidth: 18 },
      { header: "Share %", key: "Share %", kind: "pct", minWidth: 12 },
      { header: "Allocated P&L", key: "Allocated P&L", kind: "money", minWidth: 16 },
      { header: "Balance After", key: "Balance After", kind: "money", minWidth: 18 },
      { header: "Notes", key: "Notes", kind: "notes", minWidth: 24, maxWidth: 42 },
    ],
    input.entries.flatMap((entry) =>
      entry.allocations.map((allocation) => ({
        Date: formatDisplayDate(entry.entryDate),
        "Pool P&L": entry.totalPnl,
        "Pool Before": entry.poolBalanceBefore,
        "Pool After": entry.poolBalanceAfter,
        Investor: allocation.investorName,
        "Balance Before": allocation.balanceBefore,
        "Share %": Number(allocation.sharePct.toFixed(2)),
        "Allocated P&L": allocation.allocatedPnl,
        "Balance After": allocation.balanceAfter,
        Notes: entry.notes,
      })),
    ),
  );

  return workbook;
}

export async function workbookToBuffer(workbook: ExcelJS.Workbook) {
  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export function safeFilePart(value: string) {
  return value.replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "LedgerX";
}
