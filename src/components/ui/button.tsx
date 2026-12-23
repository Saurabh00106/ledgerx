import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
};

export function Button({ className, variant = "primary", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-accent text-black hover:opacity-90",
        variant === "secondary" && "border border-border bg-surface text-foreground hover:bg-surface-elevated",
        variant === "ghost" && "text-muted hover:bg-surface-elevated hover:text-foreground",
        variant === "danger" && "bg-loss-muted text-loss hover:opacity-90",
        className,
      )}
      {...props}
    />
  );
}
