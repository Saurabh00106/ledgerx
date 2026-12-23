"use client";

import { Download } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DatePreset } from "@/lib/dates";

const PRESETS: { id: DatePreset; label: string }[] = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 Days" },
  { id: "month", label: "This Month" },
  { id: "custom", label: "Custom" },
];

export function DateFilterBar({
  personalExportHref,
  poolExportHref,
}: {
  personalExportHref?: string;
  poolExportHref: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const preset = (searchParams.get("preset") as DatePreset) || "all";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";

  function update(next: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(next)) {
      if (!value) params.delete(key);
      else params.set(key, value);
    }
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="sticky top-0 z-20 -mx-4 mb-5 border-b border-border bg-background/85 px-4 py-3 backdrop-blur md:mx-0 md:rounded-2xl md:border md:px-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                update({
                  preset: item.id,
                  from: item.id === "custom" ? from : null,
                  to: item.id === "custom" ? to : null,
                })
              }
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                preset === item.id
                  ? "bg-accent text-white"
                  : "border border-border bg-surface text-muted hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {preset === "custom" ? (
            <>
              <Input
                type="date"
                value={from}
                onChange={(event) => update({ preset: "custom", from: event.target.value, to })}
                className="w-auto"
              />
              <Input
                type="date"
                value={to}
                onChange={(event) => update({ preset: "custom", from, to: event.target.value })}
                className="w-auto"
              />
            </>
          ) : null}
          {personalExportHref ? (
            <a href={personalExportHref}>
              <Button type="button" variant="secondary" className="h-9">
                <Download className="h-4 w-4" />
                My Excel
              </Button>
            </a>
          ) : null}
          <a href={poolExportHref}>
            <Button type="button" variant="secondary" className="h-9">
              <Download className="h-4 w-4" />
              Pool Excel
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
