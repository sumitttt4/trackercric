"use client";
import { forwardRef } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "ink" | "ghost" | "outline";
const styles: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-deep active:bg-accent-deep",
  ink: "bg-ink text-on-ink hover:opacity-90",
  outline: "border border-line-strong bg-card text-ink hover:border-ink",
  ghost: "text-ink-2 hover:text-ink hover:bg-ink/[0.06]",
};

export const Button = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md" | "lg" }>(
  function Button({ className, variant = "primary", size = "md", ...props }, ref) {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors disabled:opacity-40",
          size === "sm" && "h-8 px-3 text-[13px]",
          size === "md" && "h-10 px-4 text-sm",
          size === "lg" && "h-12 px-6 text-[15px]",
          styles[variant],
          className,
        )}
        {...props}
      />
    );
  },
);
