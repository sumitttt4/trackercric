"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SPRING, cn } from "@/lib/cn";

const TABS = [{ href: "/plan", label: "Day" }, { href: "/habits", label: "Habits" }, { href: "/goals", label: "Goals" }];

export function PlanTabs() {
  const path = usePathname();
  return (
    <nav aria-label="Plan views" className="inline-flex rounded-full border border-line bg-card p-1">
      {TABS.map((t) => {
        const active = path.startsWith(t.href);
        return (
          <Link key={t.href} href={t.href} aria-current={active ? "page" : undefined}
            className={cn("relative h-8 rounded-full px-4 text-[13px] font-semibold leading-8 transition-colors", active ? "text-on-ink" : "text-ink-2 hover:text-ink")}>
            {active && <motion.span layoutId="plan-tab" className="absolute inset-0 rounded-full bg-ink" transition={SPRING} />}
            <span className="relative">{t.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
