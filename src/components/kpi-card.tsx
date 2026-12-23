import { cn } from "@/lib/utils";
import { formatINR, formatINRSigned, pnlTone } from "@/lib/format";

export function KpiCard({
  label,
  value,
  hint,
  signed = false,
  display,
}: {
  label: string;
  value: number;
  hint?: string;
  signed?: boolean;
  display?: string;
}) {
  const tone = signed ? pnlTone(value) : "neutral";

  return (
    <div className="rounded-2xl border border-border bg-surface p-4 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.04)]">
      <p className="text-xs tracking-wide text-muted uppercase">{label}</p>
      <p
        className={cn(
          "mt-2 text-2xl font-semibold tabular-nums",
          tone === "profit" && "text-profit",
          tone === "loss" && "text-loss",
        )}
      >
        {display ?? (signed ? formatINRSigned(value) : formatINR(value))}
      </p>
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
