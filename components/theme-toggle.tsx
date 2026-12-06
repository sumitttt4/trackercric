"use client";
import { motion } from "framer-motion";
import { Monitor, Moon, Sun } from "@/components/ui/icons";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { SPRING, cn } from "@/lib/cn";

const OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "Match device", icon: Monitor },
] as const;

/** Three-way switch for the desktop rail. */
export function ThemeSwitch({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <div role="radiogroup" aria-label="Theme" className={cn("inline-flex rounded-full border border-line bg-card p-1", className)}>
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = mounted && theme === value;
        return (
          <button key={value} role="radio" aria-checked={active} aria-label={label} title={label} onClick={() => setTheme(value)}
            className={cn("relative grid size-8 place-items-center rounded-full transition-colors", active ? "text-on-ink" : "text-ink-2 hover:text-ink")}>
            {active && <motion.span layoutId="theme-active" className="absolute inset-0 rounded-full bg-ink" transition={SPRING} />}
            <Icon className="relative size-4" />
          </button>
        );
      })}
    </div>
  );
}

/** Single button that flips light and dark, for the mobile header. */
export function ThemeButton({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <button onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn("grid size-9 place-items-center rounded-full border border-line bg-card text-ink-2 hover:text-ink", className)}>
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}
