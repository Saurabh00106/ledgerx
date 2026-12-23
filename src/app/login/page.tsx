"use client";

import { useActionState } from "react";
import { loginAction, type AuthFormState } from "@/app/actions/auth";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

const initialState: AuthFormState = {};

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <main className="grid min-h-full place-items-center px-4">
      <div className="w-full max-w-md rounded-[28px] border border-white/10 bg-[#070707] p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between text-[10px] tracking-[0.22em] text-zinc-500 uppercase">
          <Logo />
          <span>Private access</span>
        </div>
        <h1 className="mt-8 text-4xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm text-zinc-500">
          Accounts are provisioned by the administrator. Every rupee stays attributed.
        </p>
        <form action={formAction} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="identifier">Name or mobile number</Label>
            <Input id="identifier" name="identifier" type="text" autoComplete="username" required />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>
          {state.error ? <p className="text-sm text-loss">{state.error}</p> : null}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Signing in..." : "Sign in"}
          </Button>
        </form>
      </div>
    </main>
  );
}
