import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg" | "icon";

export function buttonStyles({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}): string {
  return cn(
    "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[0.7rem] font-medium transition-[background-color,color,border-color,box-shadow,transform] duration-200",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--canvas)]",
    "disabled:cursor-not-allowed disabled:opacity-45",
    variant === "primary" &&
      "border border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)] shadow-[0_1px_0_rgba(255,255,255,0.12)_inset] hover:bg-[var(--ink-soft)] active:translate-y-px",
    variant === "secondary" &&
      "border border-[var(--line-strong)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink-muted)] hover:bg-[var(--paper-raised)] active:translate-y-px",
    variant === "ghost" &&
      "border border-transparent bg-transparent text-[var(--ink-muted)] hover:bg-[var(--paper-raised)] hover:text-[var(--ink)]",
    variant === "danger" &&
      "border border-[var(--danger)] bg-[var(--danger)] text-white hover:bg-[#a43c31]",
    size === "sm" && "h-9 px-3 text-sm",
    size === "md" && "h-11 px-4 text-sm",
    size === "lg" && "h-12 px-5 text-[0.95rem]",
    size === "icon" && "size-11 p-0",
    className,
  );
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, className })}
      {...props}
    />
  );
}
