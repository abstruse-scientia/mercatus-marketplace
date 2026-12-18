import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({ message, onRetry, className }: ErrorStateProps) {
  return (
    <div
      className={cn(
        "w-full px-4 md:px-6 py-20 text-center flex flex-col items-center justify-center",
        className,
      )}
    >
      <p className="text-xs font-medium text-destructive max-w-md">{message}</p>
      {onRetry && (
        <div className="mt-6">
          <Button type="button" variant="outline" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}
    </div>
  );
}
