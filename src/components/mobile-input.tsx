"use client";

import { INDIA_DIAL_CODE, localMobileDigits } from "@/lib/mobile";
import { cn } from "@/lib/utils";

export function MobileInput({
  value,
  onChange,
  onBlur,
  name,
  id,
  className,
  disabled,
}: {
  value?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  name?: string;
  id?: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex h-10 w-full overflow-hidden rounded-lg border border-border bg-background focus-within:ring-2 focus-within:ring-ring",
        className,
      )}
    >
      <span className="flex items-center border-r border-border px-3 text-sm text-muted">{INDIA_DIAL_CODE}</span>
      <input
        id={id}
        name={name}
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        maxLength={10}
        disabled={disabled}
        placeholder="10-digit mobile number"
        value={localMobileDigits(value ?? "")}
        onBlur={onBlur}
        onChange={(event) => onChange(localMobileDigits(event.target.value))}
        className="h-full w-full bg-transparent px-3 text-sm text-foreground outline-none placeholder:text-muted"
      />
    </div>
  );
}
