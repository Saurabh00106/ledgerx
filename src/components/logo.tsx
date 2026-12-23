export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span className="h-2 w-2 rounded-full bg-accent shadow-[0_0_10px_#22c55e]" />
      {compact ? null : (
        <span className="text-[11px] font-semibold tracking-[0.28em] text-foreground">LEDGERX</span>
      )}
    </div>
  );
}
