"use client";

import { cn } from "@/shared/lib/utils";
import { X } from "lucide-react";
import * as React from "react";

interface DialogContextValue {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
}

const DialogContext = React.createContext<DialogContextValue>({
  open: false,
});

export function useDialog() {
  return React.useContext(DialogContext);
}

export interface DialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

export function Dialog({ open = false, onOpenChange, children }: DialogProps) {
  const [mounted, setMounted] = React.useState(open);

  if (open && !mounted) {
    setMounted(true);
  }

  React.useEffect(() => {
    if (!open && mounted) {
      const timer = setTimeout(() => setMounted(false), 350);
      return () => clearTimeout(timer);
    }
  }, [open, mounted]);

  React.useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onOpenChange?.(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  const value = React.useMemo(
    () => ({ open, onOpenChange }),
    [open, onOpenChange],
  );

  if (!mounted) return null;

  return (
    <DialogContext.Provider value={value}>{children}</DialogContext.Provider>
  );
}

export interface DialogOverlayProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
}

export function DialogOverlay({
  className,
  onClick,
  ...props
}: DialogOverlayProps) {
  const { open, onOpenChange } = useDialog();

  const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    onClick?.(event);
    if (!event.defaultPrevented) {
      onOpenChange?.(false);
    }
  };

  return (
    <div
      data-slot="dialog-overlay"
      onClick={handleClick}
      className={cn(
        "fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity duration-300 ease-out",
        open ? "opacity-100" : "opacity-0 pointer-events-none",
        className,
      )}
      aria-hidden="true"
      {...props}
    />
  );
}

export interface DialogContentProps extends React.HTMLAttributes<HTMLDivElement> {
  showCloseButton?: boolean;
  sheetType?: "auto" | "fullScreen";
}

export function DialogContent({
  className,
  children,
  showCloseButton = true,
  sheetType = "auto",
  onClick,
  ...props
}: DialogContentProps) {
  const { open, onOpenChange } = useDialog();

  const handleStopPropagation = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    onClick?.(event);
  };

  const isFullScreen = sheetType === "fullScreen";

  return (
    <div
      data-slot="dialog-content"
      onClick={handleStopPropagation}
      className={cn(
        "relative z-50 w-full p-6 text-card-foreground shadow-2xl border-none select-none overflow-hidden flex flex-col",
        // Default background if not custom styled by caller
        !className?.includes("bg-") && "bg-card",
        // Mobile layout: either auto bottom-sheet or fullScreen slide from right
        isFullScreen
          ? "h-full max-h-[100dvh] rounded-none sm:rounded-3xl"
          : "rounded-t-3xl rounded-b-none max-h-[92dvh] overflow-y-auto",
        !className?.includes("p-") &&
          !className?.includes("pb-") &&
          !isFullScreen &&
          "pb-8",
        // Desktop Dialog: căn giữa, modal nổi bo góc đều đặn, mặc định 448px (cho phép override qua className)
        "sm:h-auto sm:rounded-3xl sm:max-h-[90dvh]",
        !className?.includes("p-") && !className?.includes("pb-") && "sm:pb-6",
        !className?.includes("sm:w-") &&
          !className?.includes("sm:max-w-") &&
          "sm:w-[448px] sm:max-w-[448px]",
        // Entrance & exit animations based on open status and sheetType
        open
          ? isFullScreen
            ? "animate-sheet-fullscreen-in"
            : "animate-modal-in"
          : isFullScreen
            ? "animate-sheet-fullscreen-out pointer-events-none"
            : "animate-modal-out pointer-events-none",
        className,
      )}
      {...props}
    >
      {children}

      {showCloseButton && (
        <button
          type="button"
          onClick={() => onOpenChange?.(false)}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus:outline-none cursor-pointer z-10 pointer-coarse:top-1.5 pointer-coarse:right-1.5 pointer-coarse:size-[44px] pointer-coarse:flex pointer-coarse:items-center pointer-coarse:justify-center"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export function DialogHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        "flex flex-col gap-1.5 text-center items-center",
        className,
      )}
      {...props}
    />
  );
}

export function DialogTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      data-slot="dialog-title"
      className={cn(
        "text-lg font-bold tracking-tight text-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      data-slot="dialog-description"
      className={cn("text-xs text-muted-foreground leading-relaxed", className)}
      {...props}
    />
  );
}

export function DialogFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "mt-auto pt-3 flex items-center justify-end border-t border-border/40 shrink-0 bg-card",
        className,
      )}
      {...props}
    />
  );
}
