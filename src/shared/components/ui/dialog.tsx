'use client';

import { cn } from '@/shared/lib/utils';
import { X } from 'lucide-react';
import * as React from 'react';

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
      const timer = setTimeout(() => setMounted(false), 200);
      return () => clearTimeout(timer);
    }
  }, [open, mounted]);

  React.useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onOpenChange?.(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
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
        'fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity duration-200 ease-out',
        open ? 'opacity-100' : 'opacity-0 pointer-events-none',
        className,
      )}
      aria-hidden="true"
      {...props}
    />
  );
}

export interface DialogContentProps extends React.HTMLAttributes<HTMLDivElement> {
  showCloseButton?: boolean;
}

export function DialogContent({
  className,
  children,
  showCloseButton = true,
  onClick,
  ...props
}: DialogContentProps) {
  const { open, onOpenChange } = useDialog();

  const handleStopPropagation = (event: React.MouseEvent<HTMLDivElement>) => {
    event.stopPropagation();
    onClick?.(event);
  };

  return (
    <div
      data-slot="dialog-content"
      onClick={handleStopPropagation}
      className={cn(
        'relative z-50 w-full p-6 text-card-foreground shadow-2xl border-none select-none transition-[height] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden',
        // Default background if not custom styled by caller
        !className?.includes('bg-') && 'bg-card',
        // Mobile Bottom Sheet styling: full width, dính 2 mép điện thoại, chỉ bo 2 góc trên, 2 góc dưới thẳng tắp 0px
        'rounded-t-3xl rounded-b-none max-h-[92vh] overflow-y-auto',
        !className?.includes('p-') && !className?.includes('pb-') && 'pb-8',
        // Desktop Dialog: căn giữa, modal nổi bo góc đều đặn, mặc định 448px (cho phép override qua className)
        'sm:rounded-3xl sm:max-h-[90vh]',
        !className?.includes('p-') && !className?.includes('pb-') && 'sm:pb-6',
        !className?.includes('sm:w-') &&
          !className?.includes('sm:max-w-') &&
          'sm:w-[448px] sm:max-w-[448px]',
        open ? 'animate-modal-in' : 'animate-modal-out pointer-events-none',
        className,
      )}
      {...props}
    >
      {children}

      {showCloseButton && (
        <button
          type="button"
          onClick={() => onOpenChange?.(false)}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors focus:outline-none cursor-pointer"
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
        'flex flex-col gap-1.5 text-center items-center',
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
        'text-lg font-bold tracking-tight text-foreground',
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
      className={cn('text-xs text-muted-foreground leading-relaxed', className)}
      {...props}
    />
  );
}
