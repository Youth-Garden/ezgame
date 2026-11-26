"use client";

import * as React from "react";
import { cn } from "@/shared/lib/utils";

interface InteractiveListContextValue {
  activeIndex: number;
  registerItem: (index: number, element: HTMLElement | null) => void;
  onHoverItem: (index: number) => void;
}

const InteractiveListContext =
  React.createContext<InteractiveListContextValue | null>(null);

function useInteractiveListContext() {
  const context = React.useContext(InteractiveListContext);
  if (!context) {
    throw new Error(
      "InteractiveList compound components must be rendered inside <InteractiveList />",
    );
  }
  return context;
}

/* -------------------------------------------------------------------------- */
/* Root Component                                                             */
/* -------------------------------------------------------------------------- */

export interface InteractiveListProps extends React.HTMLAttributes<HTMLDivElement> {
  selectedIndex?: number;
  onSelectIndex?: (index: number) => void;
  indicatorClassName?: string;
  pillVariant?: "secondary" | "subtle" | "primary";
}

export function InteractiveListRoot({
  selectedIndex = 0,
  onSelectIndex,
  indicatorClassName,
  pillVariant = "secondary",
  className,
  children,
  ...props
}: InteractiveListProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const itemsMapRef = React.useRef<Map<number, HTMLElement>>(new Map());

  const [hoverIndex, setHoverIndex] = React.useState<number | null>(null);
  const [indicatorRect, setIndicatorRect] = React.useState<{
    top: number;
    height: number;
    opacity: number;
  }>({ top: 0, height: 0, opacity: 0 });

  // Currently active index for indicator (hover takes precedence, then selected keyboard index)
  const activeIndex = hoverIndex !== null ? hoverIndex : selectedIndex;

  const registerItem = React.useCallback(
    (index: number, element: HTMLElement | null) => {
      if (element) {
        itemsMapRef.current.set(index, element);
      } else {
        itemsMapRef.current.delete(index);
      }
    },
    [],
  );

  const onHoverItem = React.useCallback(
    (index: number) => {
      setHoverIndex(index);
      onSelectIndex?.(index);
    },
    [onSelectIndex],
  );

  // Update floating highlight indicator position
  React.useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const targetElement = itemsMapRef.current.get(activeIndex);

    if (!targetElement) {
      setIndicatorRect((prev) => ({ ...prev, opacity: 0 }));
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const targetRect = targetElement.getBoundingClientRect();

    const top = targetRect.top - containerRect.top + container.scrollTop;
    const height = targetRect.height;

    setIndicatorRect({
      top,
      height,
      opacity: 1,
    });
  }, [activeIndex]);

  const pillVariantClasses = {
    secondary: "bg-secondary text-foreground",
    subtle: "bg-muted/70 text-foreground",
    primary: "bg-primary/10 text-primary border border-primary/20",
  };

  return (
    <InteractiveListContext.Provider
      value={{
        activeIndex,
        registerItem,
        onHoverItem,
      }}
    >
      <div
        ref={containerRef}
        onMouseLeave={() => setHoverIndex(null)}
        className={cn("relative select-none", className)}
        {...props}
      >
        {/* Floating smooth highlight pill */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute left-0 right-0 z-0 rounded-xl transition-all duration-150 ease-out",
            // Disable spring transition on touch screens to prevent sticky hover
            "@media(hover:none):transition-none",
            pillVariantClasses[pillVariant],
            indicatorClassName,
          )}
          style={{
            transform: `translate3d(0, ${indicatorRect.top}px, 0)`,
            height: `${indicatorRect.height}px`,
            opacity: indicatorRect.opacity,
          }}
        />

        {/* List items layer */}
        <div className="relative z-10 w-full">{children}</div>
      </div>
    </InteractiveListContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/* Item Component                                                             */
/* -------------------------------------------------------------------------- */

export interface InteractiveListItemProps extends React.HTMLAttributes<HTMLDivElement> {
  index: number;
  disabled?: boolean;
}

export function InteractiveListItem({
  index,
  disabled = false,
  className,
  children,
  onClick,
  ...props
}: InteractiveListItemProps) {
  const { activeIndex, registerItem, onHoverItem } =
    useInteractiveListContext();
  const itemRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    registerItem(index, itemRef.current);
    return () => {
      registerItem(index, null);
    };
  }, [index, registerItem]);

  const isActive = activeIndex === index;

  return (
    <div
      ref={itemRef}
      data-index={index}
      data-active={isActive ? "true" : "false"}
      onMouseEnter={() => {
        if (!disabled) {
          onHoverItem(index);
        }
      }}
      onClick={(e) => {
        if (!disabled) {
          onClick?.(e);
        }
      }}
      className={cn(
        "relative transition-colors duration-150 select-none",
        disabled && "opacity-50 cursor-not-allowed pointer-events-none",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Compound Export                                                            */
/* -------------------------------------------------------------------------- */

export const InteractiveList = {
  Root: InteractiveListRoot,
  Item: InteractiveListItem,
};
