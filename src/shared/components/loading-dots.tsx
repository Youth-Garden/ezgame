import { cn } from "@/shared/lib/utils";

export function LoadingDots({ className }: { className?: string }) {
  return (
    <span
      className={cn("flex items-center gap-1.5", className)}
      aria-hidden="true"
    >
      <span className="w-2.5 h-2.5 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
      <span className="w-2.5 h-2.5 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
      <span className="w-2.5 h-2.5 rounded-full bg-primary animate-bounce" />
    </span>
  );
}
