import { z } from "zod";
import { normalizeIndianMobile } from "@/lib/mobile";

const mobileSchema = z
  .string()
  .trim()
  .min(1, "Mobile number is required.")
  .refine((value) => normalizeIndianMobile(value) !== null, "Enter a valid 10-digit mobile number.");

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Name or mobile number is required."),
  password: z.string().min(1, "Password is required."),
});

export const createInvestorSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required."),
  mobile: mobileSchema,
  password: z.string().min(6, "Password must be at least 6 characters."),
});

export const resetPasswordSchema = z
  .object({
    investorId: z.string().uuid(),
    password: z.string().min(6, "Password must be at least 6 characters."),
    confirmPassword: z.string().min(1, "Confirm the new password."),
  })
  .superRefine((value, ctx) => {
    if (value.password !== value.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      });
    }
  });

export const accountIdSchema = z.object({
  userId: z.string().uuid(),
});

export const deleteAccountSchema = z.object({
  userId: z.string().uuid(),
  confirmName: z.string().trim().min(1, "Type the account name to confirm deletion."),
});

export const updateAccountSchema = z
  .object({
    userId: z.string().uuid(),
    fullName: z.string().trim().min(2, "Full name is required."),
    mobile: mobileSchema,
    password: z.string().optional(),
    confirmPassword: z.string().optional(),
  })
  .superRefine((value, ctx) => {
    const password = value.password?.trim() ?? "";
    const confirmPassword = value.confirmPassword?.trim() ?? "";

    if (!password && !confirmPassword) {
      return;
    }

    if (password.length < 6) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: "Password must be at least 6 characters.",
      });
    }

    if (password !== confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match.",
      });
    }
  });

export const capitalTransactionSchema = z.object({
  investorId: z.string().uuid(),
  type: z.enum(["DEPOSIT", "WITHDRAWAL"]),
  amount: z.coerce.number().positive("Amount must be greater than zero."),
  notes: z.string().trim().max(500).optional(),
  transactionDate: z.string().min(1, "Date is required."),
});

export const pnlEntrySchema = z.object({
  totalPnl: z.coerce.number().refine((value) => value !== 0, "P&L cannot be zero."),
  notes: z.string().trim().max(500).optional(),
  entryDate: z.string().min(1, "Date is required."),
});
