import { cn } from "@/lib/utils";

export interface SpinnerProps {
  className?: string;
}

export function Spinner({ className }: SpinnerProps) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={cn(
        "h-4 w-4 border-2 border-border border-t-foreground rounded-full animate-spin",
        className,
      )}
    />
  );
}
