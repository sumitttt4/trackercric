"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, CalendarClock, ListTodo, MessageCircle, PersonStanding, Sun } from "@/components/ui/icons";
import { ConsentGate } from "@/components/consent-gate";
import { needsConsent, prefs } from "@/lib/prefs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CoachDrawer } from "@/components/coach/coach-drawer";
import { CoachProvider } from "@/components/coach/coach-provider";
import { RingingOverlay, useReminderEngine } from "@/components/plan/reminder-engine";
import { ThemeSwitch } from "@/components/theme-toggle";
import { Sheets } from "@/components/sheets/sheets";
import { PlanChip } from "@/components/billing/plan-chip";
import { useBilling } from "@/lib/billing";
import { SPRING, cn } from "@/lib/cn";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";

type NavItem = { href: string; label: string; icon: typeof Sun; also?: string[] };
/** Simple mode: the three things an athlete does in their few minutes a day. */
const SIMPLE_NAV: NavItem[] = [
  { href: "/today", label: "Today", icon: Sun },
  { href: "/habits", label: "Habits", icon: ListTodo },
  { href: "/coach", label: "Coach", icon: MessageCircle },
];
const FULL_NAV: NavItem[] = [
  { href: "/today", label: "Today", icon: Sun },
  { href: "/plan", label: "Plan", icon: CalendarClock, also: ["/habits", "/goals"] },
  { href: "/training", label: "Training", icon: Activity },
  { href: "/body", label: "Body", icon: PersonStanding },
  { href: "/coach", label: "Coach", icon: MessageCircle },
];

function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => {
    const done = () => setH(true);
    if (useStore.persist.hasHydrated()) done();
    const unsub = useStore.persist.onFinishHydration(done);
    void useStore.getState().init();
    void useBilling.getState().load();
    return unsub;
  }, []);
  return h;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const hydrated = useHydrated();
  const setCoach = useUI((s) => s.setCoach);
  const profile = useStore((s) => s.profile);
  const pf = prefs(profile);
  const NAV = (pf.simple ? SIMPLE_NAV : FULL_NAV).filter((n) => n.href !== "/coach" || pf.coachAllowed);
  const isActive = (href: string) => (path.startsWith(href) || NAV.some((n) => n.href === href && n.also?.some((a) => path.startsWith(a))));

  return (
    <CoachProvider>
      {hydrated && <ReminderEngine />}
      <div className="min-h-dvh md:pl-[232px]">
        {/* Desktop rail */}
        <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-[232px] flex-col border-r border-line bg-canvas px-4 py-6 md:flex">
          <Link href="/today" className="flex items-center gap-2.5 px-3">
            <Wordmark />
          </Link>
          <nav className="mt-10 flex flex-col gap-0.5" aria-label="Main">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined}
                  className={cn("relative flex h-10 items-center gap-3 rounded-[10px] px-3 text-[14px] font-medium transition-colors", active ? "text-ink" : "text-ink-2 hover:text-ink")}>
                  {active && <motion.span layoutId="rail-active" className="absolute inset-0 rounded-[10px] border border-line bg-card" transition={SPRING} />}
                  <Icon className={cn("relative size-[18px]", active && "text-accent")} strokeWidth={1.8} />
                  <span className="relative">{label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto space-y-4 px-3">
            <PlanChip />
            <ThemeSwitch />
            <p className="text-xs leading-relaxed text-ink-3"><StorageNote /></p>
          </div>
        </aside>

        <main className="mx-auto w-full max-w-[1120px] px-4 pb-[calc(8rem+env(safe-area-inset-bottom))] pt-[calc(1.25rem+env(safe-area-inset-top))] sm:px-6 md:px-10 md:pb-16 md:pt-10">
          {hydrated ? children : <Skeleton />}
        </main>

        {/* Coach launcher (desktop + mobile, hidden on the coach tab) */}
        {!path.startsWith("/coach") && pf.coachAllowed && !pf.simple && (
          <button
            onClick={() => setCoach(true)}
            aria-label="Ask Coach"
            className="no-print fixed bottom-[calc(80px+env(safe-area-inset-bottom))] right-4 z-30 flex size-12 items-center justify-center gap-2.5 rounded-full bg-ink md:size-auto md:h-12 md:justify-start md:pl-4 md:pr-5 text-sm font-medium text-on-ink shadow-[0_10px_30px_-10px_rgba(20,20,19,0.5)] transition-transform hover:scale-[1.02] md:bottom-8 md:right-8"
          >
            <span className="ai-pulse grid size-2.5 place-items-center"><span className="relative size-2.5 rounded-full bg-accent" /></span>
            <span className="hidden md:inline">Ask Coach</span>
          </button>
        )}

        {/* Mobile tab bar */}
        <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
          <div className="mx-auto flex max-w-md">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              return (
                <Link key={href} href={href} aria-current={active ? "page" : undefined}
                  className={cn("relative flex h-[64px] flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium", active ? "text-ink" : "text-ink-3")}>
                  {active && <motion.span layoutId="tab-active" className="absolute top-0 h-[2px] w-8 rounded-full bg-accent" transition={SPRING} />}
                  <Icon className={cn("size-[22px]", active && "text-accent")} strokeWidth={1.8} />
                  {label}
                </Link>
              );
            })}
          </div>
        </nav>

        {hydrated && needsConsent(profile) && <ConsentGate />}
        {hydrated && <Sheets />}
        {hydrated && <CoachDrawer />}
        <RingingOverlay />
        <Toast />
      </div>
    </CoachProvider>
  );
}

function ReminderEngine() {
  useReminderEngine();
  return null;
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
        <rect x="1" y="12" width="4" height="9" rx="1" fill="var(--color-ink)" />
        <rect x="9" y="6" width="4" height="15" rx="1" fill="var(--color-ink)" />
        <rect x="17" y="1" width="4" height="20" rx="1" fill="var(--color-accent)" />
      </svg>
      <span className="display text-[22px] leading-none">Cadence</span>
    </span>
  );
}

function StorageNote() {
  const mode = useStore((s) => s.mode);
  return mode === "supabase" ? <>Synced to Supabase</> : <>Saved on this device. Add Supabase keys to sync.</>;
}

function Toast() {
  const toast = useUI((s) => s.toast);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(1rem+env(safe-area-inset-top))] z-[70] flex justify-center px-4">
      <AnimatePresence>
        {toast && (
          <motion.div key={toast.id} initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} transition={SPRING}
            className="rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-on-ink shadow-lg">
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-hidden>
      <div className="h-10 w-2/3 rounded-xl bg-line/60" />
      <div className="h-36 rounded-[20px] bg-line/40" />
      <div className="grid grid-cols-3 gap-3"><div className="h-24 rounded-[16px] bg-line/40" /><div className="h-24 rounded-[16px] bg-line/40" /><div className="h-24 rounded-[16px] bg-line/40" /></div>
    </div>
  );
}
