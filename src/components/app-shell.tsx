"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LayoutDashboard, LogOut, UserCog, Users, Wallet } from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/accounts", label: "Accounts", icon: UserCog },
  { href: "/dashboard", label: "My Account", icon: Wallet },
  { href: "/dashboard?view=pool", label: "Total Pool", icon: Users },
];

const INVESTOR_NAV = [
  { href: "/dashboard", label: "My Account", icon: LayoutDashboard },
  { href: "/dashboard?view=pool", label: "Total Pool", icon: Users },
];

export function AppShell({
  role,
  name,
  children,
}: {
  role: "ADMIN" | "INVESTOR";
  name: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const nav = role === "ADMIN" ? ADMIN_NAV : INVESTOR_NAV;

  return (
    <div className="min-h-full">
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-border bg-black/70 p-5 md:flex md:flex-col">
        <Logo />
        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {nav.map((item) => {
            const Icon = item.icon;
            const poolView = searchParams.get("view") === "pool";
            const hrefPath = item.href.split("?")[0];
            const active = item.href.includes("view=pool")
              ? pathname === "/dashboard" && poolView
              : item.href === "/dashboard"
                ? pathname === "/dashboard" && !poolView
                : hrefPath === "/admin"
                  ? pathname === "/admin"
                  : pathname === hrefPath || pathname.startsWith(`${hrefPath}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-elevated hover:text-foreground",
                  active && "bg-surface-elevated text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-3">
          <p className="truncate text-xs text-muted">{name}</p>
          <div className="flex items-center gap-2">
            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-xs text-muted hover:text-foreground"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </form>
          </div>
        </div>
      </aside>

      <div className="md:pl-60">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/80 px-4 py-3 backdrop-blur md:hidden">
          <Logo />
          <div className="flex items-center gap-2">
            <form action={logoutAction}>
              <button type="submit" className="rounded-lg border border-border p-2 text-muted">
                <LogOut className="h-4 w-4" />
              </button>
            </form>
          </div>
        </header>
        <main className="px-4 py-5 pb-24 md:px-8 md:pb-8">{children}</main>
      </div>

      <nav
        className={`fixed inset-x-0 bottom-0 z-30 grid border-t border-border bg-background/90 p-2 backdrop-blur md:hidden ${
          nav.length === 4 ? "grid-cols-4" : "grid-cols-3"
        }`}
      >
        {nav.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center gap-1 rounded-lg py-2 text-[11px] text-muted"
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
