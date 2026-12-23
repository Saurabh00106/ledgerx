"use client";

import { useMemo, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import {
  createInvestorAction,
  createPnlEntryAction,
  previewPnlAction,
  recordCapitalAction,
  resetPasswordAction,
  toggleInvestorActiveAction,
  updateAccountAction,
} from "@/app/actions/admin";
import { DateFilterBar } from "@/components/date-filter-bar";
import { KpiCard } from "@/components/kpi-card";
import { PnlCalendarCard } from "@/components/pnl-calendar-card";
import { PnlChart } from "@/components/pnl-chart";
import type { DailyPnl } from "@/lib/calendar";
import { MobileInput } from "@/components/mobile-input";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { formatIndianMobile } from "@/lib/mobile";
import { Modal } from "@/components/ui/modal";
import { formatDisplayDate } from "@/lib/dates";
import { formatINR, formatINRSigned, formatPct } from "@/lib/format";
import type { AccountSnapshot, ChartPoint, InvestorSnapshot } from "@/lib/queries";
import {
  capitalTransactionSchema,
  createInvestorSchema,
  pnlEntrySchema,
  resetPasswordSchema,
  updateAccountSchema,
} from "@/lib/validations";

type Preview = {
  poolBalanceBefore: number;
  poolBalanceAfter: number;
  totalPnl: number;
  rows: {
    investorId: string;
    fullName: string;
    balanceBefore: number;
    sharePct: number;
    allocatedPnl: number;
    balanceAfter: number;
  }[];
};

export function AdminDashboard({
  poolBalance,
  deposits,
  withdrawals,
  pnl,
  investors,
  chart,
  capital,
  allocations,
  exportQuery,
  month,
  daily,
  adminAccount,
}: {
  poolBalance: number;
  deposits: number;
  withdrawals: number;
  pnl: number;
  investors: InvestorSnapshot[];
  chart: ChartPoint[];
  capital: {
    id: string;
    investorName: string;
    type: "DEPOSIT" | "WITHDRAWAL";
    amount: number;
    transactionDate: string;
    notes: string | null;
  }[];
  allocations: {
    id: string;
    investorName: string;
    allocatedPnl: number;
    sharePct: number;
    entryDate: string;
  }[];
  exportQuery: string;
  month: { year: number; month: number; key: string };
  daily: DailyPnl[];
  adminAccount: AccountSnapshot | null;
}) {
  const [modal, setModal] = useState<"investor" | "password" | "capital" | "pnl" | "edit" | null>(null);
  const [selectedId, setSelectedId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [pnlKind, setPnlKind] = useState<"PROFIT" | "LOSS">("PROFIT");
  const [pending, startTransition] = useTransition();
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const investorForm = useForm({
    resolver: zodResolver(createInvestorSchema),
    defaultValues: { fullName: "", mobile: "", password: "" },
  });
  const passwordForm = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { investorId: "", password: "" },
  });
  const capitalForm = useForm({
    resolver: zodResolver(capitalTransactionSchema),
    defaultValues: {
      investorId: "",
      type: "DEPOSIT" as const,
      amount: "" as unknown as number,
      notes: "",
      transactionDate: today,
    },
  });
  const pnlForm = useForm({
    resolver: zodResolver(pnlEntrySchema),
    defaultValues: { totalPnl: "" as unknown as number, notes: "", entryDate: today },
  });
  const editForm = useForm({
    resolver: zodResolver(updateAccountSchema),
    defaultValues: {
      userId: "",
      fullName: "",
      mobile: "",
      password: "",
      confirmPassword: "",
    },
  });

  function openEdit(account: { id: string; fullName: string; mobile: string }) {
    setSelectedId(account.id);
    setError(null);
    editForm.reset({
      userId: account.id,
      fullName: account.fullName,
      mobile: account.mobile,
      password: "",
      confirmPassword: "",
    });
    setModal("edit");
  }

  function signedPnl(amount: number, kind: "PROFIT" | "LOSS" = pnlKind) {
    const absolute = Math.abs(Number(amount) || 0);
    return kind === "LOSS" ? -absolute : absolute;
  }

  async function refreshPnlPreview(amount: number, kind: "PROFIT" | "LOSS" = pnlKind) {
    const totalPnl = signedPnl(amount, kind);
    if (!totalPnl) {
      setPreview(null);
      return;
    }
    const result = await previewPnlAction(totalPnl);
    if (result.ok) {
      setPreview(result.preview);
      setError(null);
    } else {
      setPreview(null);
      setError(result.error);
    }
  }

  function closeModal() {
    setModal(null);
    setError(null);
    setPreview(null);
    setPnlKind("PROFIT");
  }

  return (
    <div>
      <PnlCalendarCard
        year={month.year}
        month={month.month}
        monthKey={month.key}
        daily={daily}
        poolBalance={poolBalance}
        investorCount={investors.length}
        subtitle="Admin"
      />

      <div className="mt-5 mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] text-muted uppercase">Admin</p>
          <h2 className="text-2xl font-semibold">Pool control room</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" onClick={() => setModal("investor")}>
            Add Investor
          </Button>
          <Button type="button" variant="secondary" onClick={() => setModal("capital")}>
            Deposit / Withdraw
          </Button>
          <Button type="button" onClick={() => setModal("pnl")}>
            Add P&L
          </Button>
        </div>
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
        <KpiCard label="Pool Balance" value={poolBalance} hint={`${investors.length} investors`} />
        <KpiCard label="Period P&L" value={pnl} signed />
        <KpiCard label="Period Deposits" value={deposits} />
        <KpiCard label="Period Withdrawals" value={withdrawals} />
      </motion.div>

      <section className="mt-5">
        <h2 className="mb-3 text-sm font-medium text-muted">Pool growth</h2>
        <PnlChart data={chart} />
      </section>

      {adminAccount ? (
        <section className="mt-6 overflow-hidden rounded-2xl border border-border">
          <div className="border-b border-border px-4 py-3 text-sm font-medium">Admin account</div>
          <div className="flex flex-col gap-3 px-4 py-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="font-medium">{adminAccount.fullName}</p>
              <p className="text-xs text-muted">{formatIndianMobile(adminAccount.mobile)}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                className="h-8 px-3 text-xs"
                onClick={() => openEdit(adminAccount)}
              >
                Edit details
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="h-8 px-3 text-xs"
                onClick={() => {
                  setSelectedId(adminAccount.id);
                  passwordForm.setValue("investorId", adminAccount.id);
                  setModal("password");
                }}
              >
                Reset Password
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      <section id="investors" className="mt-6 overflow-hidden rounded-2xl border border-border">
        <div className="border-b border-border px-4 py-3 text-sm font-medium">Pool participants</div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Account</th>
                <th className="px-4 py-3 font-medium">Balance</th>
                <th className="px-4 py-3 font-medium">Share</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {investors.map((investor) => (
                <tr key={investor.id} className="border-t border-border">
                  <td className="px-4 py-3">
                    <div className="font-medium">
                      {investor.fullName}
                      {investor.role === "ADMIN" ? (
                        <span className="ml-2 text-[10px] tracking-wide text-accent uppercase">Admin</span>
                      ) : null}
                    </div>
                    <div className="text-xs text-muted">{formatIndianMobile(investor.mobile)}</div>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{formatINR(investor.currentBalance)}</td>
                  <td className="px-4 py-3 tabular-nums">{formatPct(investor.sharePct)}</td>
                  <td className="px-4 py-3">
                    <span className={investor.isActive ? "text-profit" : "text-loss"}>
                      {investor.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        className="h-8 px-3 text-xs"
                        onClick={() => openEdit(investor)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        className="h-8 px-3 text-xs"
                        onClick={() => {
                          setSelectedId(investor.id);
                          passwordForm.setValue("investorId", investor.id);
                          setModal("password");
                        }}
                      >
                        Reset Password
                      </Button>
                      {investor.role === "INVESTOR" ? (
                        <Button
                          type="button"
                          variant="ghost"
                          className="h-8 px-3 text-xs"
                          onClick={() =>
                            startTransition(async () => {
                              await toggleInvestorActiveAction(investor.id);
                            })
                          }
                        >
                          {investor.isActive ? "Deactivate" : "Activate"}
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="ledger" className="mt-6 grid gap-4 xl:grid-cols-2">
        <LedgerTable
          title="Capital transactions"
          rows={capital.map((row) => [
            formatDisplayDate(row.transactionDate),
            row.investorName,
            row.type,
            formatINR(row.amount),
          ])}
        />
        <LedgerTable
          title="P&L allocations"
          rows={allocations.map((row) => [
            formatDisplayDate(row.entryDate),
            row.investorName,
            formatPct(row.sharePct),
            formatINRSigned(row.allocatedPnl),
          ])}
        />
      </section>

      <Modal open={modal === "investor"} onOpenChange={(open) => !open && closeModal()} title="Add Investor">
        <form
          className="space-y-3"
          onSubmit={investorForm.handleSubmit((values) =>
            startTransition(async () => {
              const result = await createInvestorAction(values);
              if (!result.ok) setError(result.error ?? "Could not create investor.");
              else {
                investorForm.reset();
                closeModal();
              }
            }),
          )}
        >
          <div>
            <Label>Full name</Label>
            <Input {...investorForm.register("fullName")} />
          </div>
          <div>
            <Label>Mobile number</Label>
            <Controller
              control={investorForm.control}
              name="mobile"
              render={({ field }) => (
                <MobileInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} name={field.name} />
              )}
            />
          </div>
          <div>
            <Label>Temporary password</Label>
            <Input type="password" {...investorForm.register("password")} />
          </div>
          {error ? <p className="text-sm text-loss">{error}</p> : null}
          <Button type="submit" disabled={pending} className="w-full">
            Create account
          </Button>
        </form>
      </Modal>

      <Modal open={modal === "edit"} onOpenChange={(open) => !open && closeModal()} title="Edit account">
        <form
          className="space-y-3"
          onSubmit={editForm.handleSubmit((values) =>
            startTransition(async () => {
              const result = await updateAccountAction({ ...values, userId: selectedId });
              if (!result.ok) setError(result.error ?? "Could not update account.");
              else closeModal();
            }),
          )}
        >
          <div>
            <Label>Full name</Label>
            <Input {...editForm.register("fullName")} />
          </div>
          <div>
            <Label>Mobile number</Label>
            <Controller
              control={editForm.control}
              name="mobile"
              render={({ field }) => (
                <MobileInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} name={field.name} />
              )}
            />
          </div>
          <div>
            <Label>New password</Label>
            <Input type="password" placeholder="Leave blank to keep current password" {...editForm.register("password")} />
          </div>
          <div>
            <Label>Confirm new password</Label>
            <Input type="password" {...editForm.register("confirmPassword")} />
          </div>
          {error ? <p className="text-sm text-loss">{error}</p> : null}
          <Button type="submit" disabled={pending} className="w-full">
            Save changes
          </Button>
        </form>
      </Modal>

      <Modal open={modal === "password"} onOpenChange={(open) => !open && closeModal()} title="Reset Password">
        <form
          className="space-y-3"
          onSubmit={passwordForm.handleSubmit((values) =>
            startTransition(async () => {
              const result = await resetPasswordAction({ ...values, investorId: selectedId });
              if (!result.ok) setError(result.error ?? "Could not reset password.");
              else {
                passwordForm.reset();
                closeModal();
              }
            }),
          )}
        >
          <div>
            <Label>New password</Label>
            <Input type="password" {...passwordForm.register("password")} />
          </div>
          {error ? <p className="text-sm text-loss">{error}</p> : null}
          <Button type="submit" disabled={pending} className="w-full">
            Update password
          </Button>
        </form>
      </Modal>

      <Modal open={modal === "capital"} onOpenChange={(open) => !open && closeModal()} title="Deposit / Withdrawal">
        <form
          className="space-y-3"
          onSubmit={capitalForm.handleSubmit((values) =>
            startTransition(async () => {
              const result = await recordCapitalAction(values);
              if (!result.ok) setError(result.error ?? "Could not save transaction.");
              else {
                capitalForm.reset({ ...capitalForm.getValues(), amount: "" as unknown as number, notes: "" });
                closeModal();
              }
            }),
          )}
        >
          <div>
            <Label>Account</Label>
            <Select {...capitalForm.register("investorId")}>
              <option value="">Select account</option>
              {investors.map((investor) => (
                <option key={investor.id} value={investor.id}>
                  {investor.fullName}
                  {investor.role === "ADMIN" ? " (Admin)" : ""}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Type</Label>
            <Select {...capitalForm.register("type")}>
              <option value="DEPOSIT">Deposit</option>
              <option value="WITHDRAWAL">Withdrawal</option>
            </Select>
          </div>
          <div>
            <Label>Amount</Label>
            <Input
              type="number"
              step="0.01"
              inputMode="decimal"
              placeholder="Enter amount"
              {...capitalForm.register("amount")}
            />
          </div>
          <div>
            <Label>Date</Label>
            <Input type="date" {...capitalForm.register("transactionDate")} />
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea {...capitalForm.register("notes")} />
          </div>
          {error ? <p className="text-sm text-loss">{error}</p> : null}
          <Button type="submit" disabled={pending} className="w-full">
            Save transaction
          </Button>
        </form>
      </Modal>

      <Modal open={modal === "pnl"} onOpenChange={(open) => !open && closeModal()} title="Add P&L Entry">
        <form
          className="space-y-3"
          onSubmit={pnlForm.handleSubmit((values) =>
            startTransition(async () => {
              const result = await createPnlEntryAction({
                ...values,
                totalPnl: signedPnl(values.totalPnl),
              });
              if (!result.ok) setError(result.error ?? "Could not save P&L.");
              else {
                pnlForm.reset({ totalPnl: "" as unknown as number, notes: "", entryDate: today });
                closeModal();
              }
            }),
          )}
        >
          <div>
            <Label>Result</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setPnlKind("PROFIT");
                  void refreshPnlPreview(Number(pnlForm.getValues("totalPnl")), "PROFIT");
                }}
                className={`h-10 rounded-lg border text-sm font-medium ${
                  pnlKind === "PROFIT"
                    ? "border-profit bg-profit/15 text-profit"
                    : "border-border bg-background text-muted"
                }`}
              >
                Profit
              </button>
              <button
                type="button"
                onClick={() => {
                  setPnlKind("LOSS");
                  void refreshPnlPreview(Number(pnlForm.getValues("totalPnl")), "LOSS");
                }}
                className={`h-10 rounded-lg border text-sm font-medium ${
                  pnlKind === "LOSS"
                    ? "border-loss bg-loss/15 text-loss"
                    : "border-border bg-background text-muted"
                }`}
              >
                Loss
              </button>
            </div>
          </div>
          <div>
            <Label>{pnlKind === "PROFIT" ? "Profit amount" : "Loss amount"}</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder={pnlKind === "PROFIT" ? "Enter profit amount" : "Enter loss amount"}
              {...pnlForm.register("totalPnl", {
                onChange: async (event) => {
                  await refreshPnlPreview(Number(event.target.value));
                },
              })}
            />
          </div>
          <div>
            <Label>Date</Label>
            <Input type="date" {...pnlForm.register("entryDate")} />
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea {...pnlForm.register("notes")} />
          </div>
          {preview ? (
            <div className="overflow-hidden rounded-xl border border-border">
              <div className="border-b border-border px-3 py-2 text-xs text-muted">
                Live allocation preview · Pool {formatINR(preview.poolBalanceBefore)} →{" "}
                {formatINR(preview.poolBalanceAfter)}
              </div>
              <table className="min-w-full text-left text-xs">
                <thead className="text-muted">
                  <tr>
                    <th className="px-3 py-2">Investor</th>
                    <th className="px-3 py-2">Share</th>
                    <th className="px-3 py-2">P&L</th>
                    <th className="px-3 py-2">After</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.rows.map((row) => (
                    <tr key={row.investorId} className="border-t border-border">
                      <td className="px-3 py-2">{row.fullName}</td>
                      <td className="px-3 py-2 tabular-nums">{formatPct(row.sharePct)}</td>
                      <td className="px-3 py-2 tabular-nums">{formatINRSigned(row.allocatedPnl)}</td>
                      <td className="px-3 py-2 tabular-nums">{formatINR(row.balanceAfter)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
          {error ? <p className="text-sm text-loss">{error}</p> : null}
          <Button type="submit" disabled={pending} className="w-full">
            Save immutable snapshot
          </Button>
        </form>
      </Modal>
    </div>
  );
}

function LedgerTable({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <div className="border-b border-border px-4 py-3 text-sm font-medium">{title}</div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-muted">No records in this date range.</td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr key={`${title}-${index}`} className="border-t border-border">
                  {row.map((cell) => (
                    <td key={cell} className="px-4 py-3 tabular-nums">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
