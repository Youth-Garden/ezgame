import * as React from "react";
import { cn } from "@/shared/lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: boolean;
  errorMessage?: string;
  rightElement?: React.ReactNode;
  containerClassName?: string;
  inputSize?: "default" | "sm" | "lg";
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      errorMessage,
      rightElement,
      className = "",
      containerClassName = "",
      inputSize = "default",
      type = "text",
      id,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;

    const sizeStyles = {
      sm: "h-9 px-3 text-xs rounded-xl",
      default: "h-10 px-3.5 text-xs sm:text-sm rounded-xl",
      lg: "h-11 px-4 text-sm rounded-2xl",
    };

    const inputNode = (
      <div className="relative w-full flex items-center">
        <input
          id={inputId}
          type={type}
          ref={ref}
          className={cn(
            "w-full pointer-coarse:min-h-11 bg-secondary text-foreground placeholder:text-muted-foreground/60 placeholder:font-normal outline-none border-none focus:ring-1.5 focus:ring-primary transition-all font-normal",
            sizeStyles[inputSize],
            rightElement && !className?.includes("pr-") && "pr-11",
            error && "focus:ring-destructive text-destructive",
            className,
          )}
          {...props}
        />
        {rightElement && (
          <div className="absolute right-1 sm:right-1.5 flex items-center justify-center">
            {rightElement}
          </div>
        )}
      </div>
    );

    if (!label && !errorMessage) {
      return inputNode;
    }

    return (
      <div className={cn("w-full flex flex-col gap-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-semibold text-foreground tracking-tight select-none"
          >
            {label}
          </label>
        )}
        {inputNode}
        {errorMessage && (
          <span className="text-[11px] text-destructive font-medium">
            {errorMessage}
          </span>
        )}
      </div>
    );
  },
);

Input.displayName = "Input";
