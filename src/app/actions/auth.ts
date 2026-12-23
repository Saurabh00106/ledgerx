"use server";

import { redirect } from "next/navigation";
import {
  authenticateUser,
  clearSessionCookie,
  homeForRole,
  setSessionCookie,
  signSession,
} from "@/lib/auth";
import { loginSchema } from "@/lib/validations";

export type AuthFormState = {
  error?: string;
};

export async function loginAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    identifier: String(formData.get("identifier") ?? ""),
    password: String(formData.get("password") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid login details." };
  }

  const result = await authenticateUser(parsed.data.identifier, parsed.data.password);
  if ("error" in result && result.error) {
    return { error: result.error };
  }

  if (!result.user) {
    return { error: "Invalid name or password." };
  }

  const token = await signSession(result.user);
  await setSessionCookie(token);
  redirect(homeForRole(result.user.role));
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login");
}
