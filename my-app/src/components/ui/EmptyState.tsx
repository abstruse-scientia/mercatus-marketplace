import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface EmptyStateAction {
  label: string;
  onClick?: () => void;
  href?: string;
}

export interface EmptyStateProps {
  title: string;
  text?: string;
  action?: EmptyStateAction;
  className?: string;
}

export function EmptyState({ title, text, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "w-full px-4 md:px-6 py-20 text-center flex flex-col items-center justify-center",
        className,
      )}
    >
      <p className="text-xs uppercase font-semibold tracking-wide text-foreground">
        {title}
      </p>
      {text && (
        <p className="text-xs text-muted-foreground mt-2 max-w-sm">{text}</p>
      )}
      {action && (
        <div className="mt-6">
          {action.href ? (
            <Button asChild>
              <Link to={action.href}>{action.label}</Link>
            </Button>
          ) : (
            <Button type="button" onClick={action.onClick}>
              {action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
