"use client";

import { useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createInvestorAction,
  deleteAccountAction,
  resetPasswordAction,
  toggleAccountActiveAction,
  updateAccountAction,
} from "@/app/actions/admin";
import { MobileInput } from "@/components/mobile-input";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { formatDisplayDate } from "@/lib/dates";
import { formatINR, formatPct } from "@/lib/format";
import { formatIndianMobile } from "@/lib/mobile";
import type { InvestorSnapshot } from "@/lib/queries";
import {
  createInvestorSchema,
  resetPasswordSchema,
  updateAccountSchema,
} from "@/lib/validations";

type ModalKind = "investor" | "edit" | "password" | "delete" | null;

export function AccountsManager({
  accounts,
  currentAdminId,
}: {
  accounts: InvestorSnapshot[];
  currentAdminId: string;
}) {
  const [modal, setModal] = useState<ModalKind>(null);
  const [selected, setSelected] = useState<InvestorSnapshot | null>(null);
  const [confirmName, setConfirmName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const investorForm = useForm({
    resolver: zodResolver(createInvestorSchema),
    defaultValues: { fullName: "", mobile: "", password: "" },
  });
  const passwordForm = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { investorId: "", password: "", confirmPassword: "" },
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

  const adminCount = accounts.filter((account) => account.role === "ADMIN").length;
  const investorCount = accounts.filter((account) => account.role === "INVESTOR").length;
  const inactiveCount = accounts.filter((account) => !account.isActive).length;

  function closeModal() {
    setModal(null);
    setSelected(null);
    setConfirmName("");
    setError(null);
  }

  function openEdit(account: InvestorSnapshot) {
    setSelected(account);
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

  function openPassword(account: InvestorSnapshot) {
    setSelected(account);
    setError(null);
    passwordForm.reset({ investorId: account.id, password: "", confirmPassword: "" });
    setModal("password");
  }

  function openDelete(account: InvestorSnapshot) {
    setSelected(account);
    setConfirmName("");
    setError(null);
    setModal("delete");
  }

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs tracking-[0.2em] text-muted uppercase">Admin</p>
          <h2 className="text-2xl font-semibold">Accounts</h2>
          <p className="mt-1 text-sm text-muted">
            Manage every admin and investor account from one place.
          </p>
        </div>
        <Button type="button" onClick={() => setModal("investor")}>
          Add Investor
        </Button>
      </div>

      <div className="mb-5 grid gap-3 md:grid-cols-3">
        <SummaryCard label="Total accounts" value={String(accounts.length)} />
        <SummaryCard label="Admins / Investors" value={`${adminCount} / ${investorCount}`} />
        <SummaryCard label="Inactive" value={String(inactiveCount)} />
      </div>

      <section className="overflow-hidden rounded-2xl border border-border">
        <div className="border-b border-border px-4 py-3 text-sm font-medium">All accounts</div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-surface text-xs text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Account</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Balance</th>
                <th className="px-4 py-3 font-medium">Share</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Created</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => {
                const isSelf = account.id === currentAdminId;
                return (
                  <tr key={account.id} className="border-t border-border">
                    <td className="px-4 py-3">
                      <div className="font-medium">
                        {account.fullName}
                        {isSelf ? (
                          <span className="ml-2 text-[10px] tracking-wide text-muted uppercase">You</span>
                        ) : null}
                      </div>
                      <div className="text-xs text-muted">{formatIndianMobile(account.mobile)}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={account.role === "ADMIN" ? "text-accent" : "text-foreground"}>
                        {account.role === "ADMIN" ? "Admin" : "Investor"}
                      </span>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{formatINR(account.currentBalance)}</td>
                    <td className="px-4 py-3 tabular-nums">{formatPct(account.sharePct)}</td>
                    <td className="px-4 py-3">
                      <span className={account.isActive ? "text-profit" : "text-loss"}>
                        {account.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted">{formatDisplayDate(account.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          className="h-8 px-3 text-xs"
                          onClick={() => openEdit(account)}
                        >
                          Update
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          className="h-8 px-3 text-xs"
                          onClick={() => openPassword(account)}
                        >
                          Change password
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          className="h-8 px-3 text-xs"
                          disabled={pending || (isSelf && account.isActive)}
                          onClick={() =>
                            startTransition(async () => {
                              const result = await toggleAccountActiveAction({ userId: account.id });
                              if (!result.ok) setError(result.error ?? "Could not update account status.");
                              else setError(null);
                            })
                          }
                        >
                          {account.isActive ? "Deactivate" : "Activate"}
                        </Button>
                        <Button
                          type="button"
                          variant="danger"
                          className="h-8 px-3 text-xs"
                          disabled={isSelf}
                          onClick={() => openDelete(account)}
                        >
                          Permanent delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
      {error && !modal ? <p className="mt-3 text-sm text-loss">{error}</p> : null}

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

      <Modal open={modal === "edit"} onOpenChange={(open) => !open && closeModal()} title="Update account">
        <form
          className="space-y-3"
          onSubmit={editForm.handleSubmit((values) =>
            startTransition(async () => {
              const result = await updateAccountAction({ ...values, userId: selected?.id ?? "" });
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
          {error ? <p className="text-sm text-loss">{error}</p> : null}
          <Button type="submit" disabled={pending} className="w-full">
            Save changes
          </Button>
        </form>
      </Modal>

      <Modal
        open={modal === "password"}
        onOpenChange={(open) => !open && closeModal()}
        title="Change password"
      >
        <form
          className="space-y-3"
          onSubmit={passwordForm.handleSubmit((values) =>
            startTransition(async () => {
              const result = await resetPasswordAction({ ...values, investorId: selected?.id ?? "" });
              if (!result.ok) setError(result.error ?? "Could not change password.");
              else {
                passwordForm.reset();
                closeModal();
              }
            }),
          )}
        >
          <p className="text-sm text-muted">
            Set a new password for {selected?.fullName ?? "this account"}.
          </p>
          <div>
            <Label>New password</Label>
            <Input type="password" {...passwordForm.register("password")} />
          </div>
          <div>
            <Label>Confirm new password</Label>
            <Input type="password" {...passwordForm.register("confirmPassword")} />
          </div>
          {error ? <p className="text-sm text-loss">{error}</p> : null}
          <Button type="submit" disabled={pending} className="w-full">
            Update password
          </Button>
        </form>
      </Modal>

      <Modal
        open={modal === "delete"}
        onOpenChange={(open) => !open && closeModal()}
        title="Permanent delete"
      >
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!selected) return;
            startTransition(async () => {
              const result = await deleteAccountAction({
                userId: selected.id,
                confirmName,
              });
              if (!result.ok) setError(result.error ?? "Could not permanently delete this account.");
              else closeModal();
            });
          }}
        >
          <p className="text-sm text-muted">
            This removes {selected?.fullName ?? "this account"} and that account&apos;s capital and P&amp;L
            records. Type the account name to confirm.
          </p>
          {selected && selected.currentBalance !== 0 ? (
            <p className="text-sm text-loss">
              Remaining balance is {formatINR(selected.currentBalance)}. Withdraw it before deleting.
            </p>
          ) : null}
          <div>
            <Label>Account name</Label>
            <Input
              value={confirmName}
              onChange={(event) => setConfirmName(event.target.value)}
              placeholder={selected?.fullName ?? "Account name"}
            />
          </div>
          {error ? <p className="text-sm text-loss">{error}</p> : null}
          <Button type="submit" variant="danger" disabled={pending} className="w-full">
            Permanently delete
          </Button>
        </form>
      </Modal>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
    </div>
  );
}
