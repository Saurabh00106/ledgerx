"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { requireAdmin, setSessionCookie, signSession } from "@/lib/auth";
import { allocatePnl, parseAmount, serializeAllocation } from "@/lib/allocation";
import { normalizeIndianMobile } from "@/lib/mobile";
import { prisma } from "@/lib/prisma";
import { roundMoney, ZERO } from "@/lib/money";
import {
  accountIdSchema,
  capitalTransactionSchema,
  createInvestorSchema,
  deleteAccountSchema,
  pnlEntrySchema,
  resetPasswordSchema,
  updateAccountSchema,
} from "@/lib/validations";

export type ActionResult = {
  ok: boolean;
  error?: string;
};

function refreshApp() {
  revalidatePath("/admin");
  revalidatePath("/admin/accounts");
  revalidatePath("/dashboard");
}

export async function createInvestorAction(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = createInvestorSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid investor details." };
  }

  const mobile = normalizeIndianMobile(parsed.data.mobile);
  if (!mobile) {
    return { ok: false, error: "Enter a valid 10-digit mobile number." };
  }

  const existing = await prisma.user.findUnique({ where: { mobile } });
  if (existing) {
    return { ok: false, error: "An account with this mobile number already exists." };
  }

  await prisma.user.create({
    data: {
      fullName: parsed.data.fullName.trim(),
      mobile,
      passwordHash: await hash(parsed.data.password, 12),
      role: "INVESTOR",
      currentBalance: 0,
      isActive: true,
    },
  });

  refreshApp();
  return { ok: true };
}

export async function resetPasswordAction(input: unknown): Promise<ActionResult> {
  await requireAdmin();
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid password." };
  }

  const account = await prisma.user.findUnique({ where: { id: parsed.data.investorId } });
  if (!account) {
    return { ok: false, error: "Account not found." };
  }

  await prisma.user.update({
    where: { id: account.id },
    data: { passwordHash: await hash(parsed.data.password, 12) },
  });

  refreshApp();
  return { ok: true };
}

export async function updateAccountAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = updateAccountSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid account details." };
  }

  const account = await prisma.user.findUnique({ where: { id: parsed.data.userId } });
  if (!account) {
    return { ok: false, error: "Account not found." };
  }

  const mobile = normalizeIndianMobile(parsed.data.mobile);
  if (!mobile) {
    return { ok: false, error: "Enter a valid 10-digit mobile number." };
  }

  const existing = await prisma.user.findUnique({ where: { mobile } });
  if (existing && existing.id !== account.id) {
    return { ok: false, error: "An account with this mobile number already exists." };
  }

  const password = parsed.data.password?.trim() ?? "";
  const updated = await prisma.user.update({
    where: { id: account.id },
    data: {
      fullName: parsed.data.fullName.trim(),
      mobile,
      ...(password ? { passwordHash: await hash(password, 12) } : {}),
    },
  });

  if (updated.id === admin.id) {
    const token = await signSession({
      id: updated.id,
      mobile: updated.mobile,
      fullName: updated.fullName,
      role: updated.role,
    });
    await setSessionCookie(token);
  }

  refreshApp();
  return { ok: true };
}

export async function toggleAccountActiveAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = accountIdSchema.safeParse(typeof input === "string" ? { userId: input } : input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid account." };
  }

  const account = await prisma.user.findUnique({ where: { id: parsed.data.userId } });
  if (!account) {
    return { ok: false, error: "Account not found." };
  }

  if (account.id === admin.id && account.isActive) {
    return { ok: false, error: "You cannot deactivate your own account." };
  }

  if (account.role === "ADMIN" && account.isActive) {
    const activeAdmins = await prisma.user.count({
      where: { role: "ADMIN", isActive: true },
    });
    if (activeAdmins <= 1) {
      return { ok: false, error: "At least one active admin account is required." };
    }
  }

  await prisma.user.update({
    where: { id: account.id },
    data: { isActive: !account.isActive },
  });

  refreshApp();
  return { ok: true };
}

export async function toggleInvestorActiveAction(investorId: string): Promise<ActionResult> {
  return toggleAccountActiveAction({ userId: investorId });
}

export async function deleteAccountAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid delete request." };
  }

  const account = await prisma.user.findUnique({ where: { id: parsed.data.userId } });
  if (!account) {
    return { ok: false, error: "Account not found." };
  }

  if (account.fullName.trim() !== parsed.data.confirmName.trim()) {
    return { ok: false, error: "Type the exact account name to confirm permanent deletion." };
  }

  if (account.id === admin.id) {
    return { ok: false, error: "You cannot permanently delete your own account." };
  }

  if (account.role === "ADMIN") {
    const adminCount = await prisma.user.count({ where: { role: "ADMIN" } });
    if (adminCount <= 1) {
      return { ok: false, error: "The last admin account cannot be deleted." };
    }
  }

  if (!roundMoney(account.currentBalance).eq(0)) {
    return {
      ok: false,
      error: "Withdraw the remaining balance before permanently deleting this account.",
    };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.capitalTransaction.updateMany({
        where: { createdById: account.id },
        data: { createdById: admin.id },
      });
      await tx.pnlEntry.updateMany({
        where: { createdById: account.id },
        data: { createdById: admin.id },
      });
      await tx.pnlAllocation.deleteMany({ where: { investorId: account.id } });
      await tx.capitalTransaction.deleteMany({ where: { investorId: account.id } });
      await tx.user.delete({ where: { id: account.id } });
    });
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Could not permanently delete this account.",
    };
  }

  refreshApp();
  return { ok: true };
}

export async function recordCapitalAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = capitalTransactionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid transaction." };
  }

  const amount = parseAmount(parsed.data.amount);
  if (amount.lte(0)) {
    return { ok: false, error: "Amount must be greater than zero." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const investor = await tx.user.findUnique({ where: { id: parsed.data.investorId } });
      if (!investor) {
        throw new Error("Account not found.");
      }

      const balanceBefore = roundMoney(investor.currentBalance);
      const balanceAfter =
        parsed.data.type === "DEPOSIT"
          ? roundMoney(balanceBefore.plus(amount))
          : roundMoney(balanceBefore.minus(amount));

      if (balanceAfter.lt(0)) {
        throw new Error("Withdrawal exceeds the account's current balance.");
      }

      await tx.user.update({
        where: { id: investor.id },
        data: { currentBalance: balanceAfter },
      });

      await tx.capitalTransaction.create({
        data: {
          investorId: investor.id,
          type: parsed.data.type,
          amount,
          balanceBefore,
          balanceAfter,
          notes: parsed.data.notes || null,
          transactionDate: new Date(`${parsed.data.transactionDate}T12:00:00.000+05:30`),
          createdById: admin.id,
        },
      });
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save transaction." };
  }

  refreshApp();
  return { ok: true };
}

export async function previewPnlAction(totalPnl: number) {
  await requireAdmin();
  const investors = await prisma.user.findMany({
    orderBy: { fullName: "asc" },
  });

  try {
    return { ok: true as const, preview: serializeAllocation(allocatePnl(investors, totalPnl)) };
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof Error ? error.message : "Could not preview allocation.",
    };
  }
}

export async function createPnlEntryAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = pnlEntrySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid P&L entry." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      const investors = await tx.user.findMany({
        orderBy: { fullName: "asc" },
      });

      const allocation = allocatePnl(investors, parsed.data.totalPnl);
      if (allocation.poolBalanceBefore.lte(ZERO)) {
        throw new Error("P&L can only be recorded when the pool balance is greater than zero.");
      }

      const entry = await tx.pnlEntry.create({
        data: {
          totalPnl: allocation.totalPnl,
          poolBalanceBefore: allocation.poolBalanceBefore,
          poolBalanceAfter: allocation.poolBalanceAfter,
          entryDate: new Date(`${parsed.data.entryDate}T12:00:00.000+05:30`),
          notes: parsed.data.notes || null,
          createdById: admin.id,
        },
      });

      for (const row of allocation.rows) {
        await tx.pnlAllocation.create({
          data: {
            pnlEntryId: entry.id,
            investorId: row.investorId,
            balanceBefore: row.balanceBefore,
            sharePct: row.sharePct,
            allocatedPnl: row.allocatedPnl,
            balanceAfter: row.balanceAfter,
          },
        });

        await tx.user.update({
          where: { id: row.investorId },
          data: { currentBalance: row.balanceAfter },
        });
      }
    });
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Could not save P&L entry." };
  }

  refreshApp();
  return { ok: true };
}
