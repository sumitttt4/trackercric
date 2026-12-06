import type { Metadata } from "next";
import Link from "next/link";
import { PlayBadge } from "@/components/landing/play-badge";
import { Phone } from "@/components/landing/phone";
import { Mascot, type Pose } from "@/components/mascot";
import { Wordmark } from "@/components/shell/shell";
import { Check } from "@/components/ui/icons";
import { FREE_FEATURES, PRO_FEATURES, PRO_PRICE_INR, TRIAL_DAYS } from "@/lib/plan";

export const metadata: Metadata = {
  title: "Cadence: the daily tracker for athletes",
  description: "Check in each morning, log training in seconds, plan your day with alarms and to-dos, and get a coach that reads your numbers. Free on Android.",
};

const FEATURES: Array<{ pose: Pose; title: string; body: string }> = [
  { pose: "wave", title: "A 30-second morning check-in", body: "Rate sleep, stress, fatigue and soreness. Cadence compares it with your own two-week baseline and tells you to push, watch or back off." },
  { pose: "run", title: "Training load that means something", body: "Log minutes and effort. Cadence tracks this week against your four-week average and flags spikes before they turn into injuries." },
  { pose: "stretch", title: "Your whole day in one place", body: "Alarms for wake-up, prehab and lights out. To-dos with reminders. Habits with streaks you'll want to keep." },
  { pose: "cheer", title: "A coach that knows your numbers", body: "Say “75 min football, felt like an 8, hamstring tight” and it's logged. Ask how you're tracking and get an answer from your own data." },
];

export default function Landing() {
  return (
    <div className="min-h-dvh overflow-x-clip bg-canvas text-ink">
      {/* nav */}
      <header className="mx-auto flex max-w-[1180px] items-center justify-between px-5 py-5 sm:px-8">
        <Wordmark />
        <nav className="flex items-center gap-1 sm:gap-2">
          <a href="#features" className="hidden rounded-full px-3 py-2 text-[14px] text-ink-2 hover:text-ink sm:block">Features</a>
          <a href="#pricing" className="hidden rounded-full px-3 py-2 text-[14px] text-ink-2 hover:text-ink sm:block">Pricing</a>
          <Link href="/today" className="rounded-full border border-line bg-card px-4 py-2 text-[14px] font-semibold hover:border-line-strong">Open web app</Link>
        </nav>
      </header>

      {/* hero */}
      <section className="mx-auto grid max-w-[1180px] items-center gap-12 px-5 pb-20 pt-8 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:pb-28 lg:pt-14">
        <div>
          <h1 className="display text-[52px] leading-[0.95] sm:text-[76px] lg:text-[88px]">
            Train hard.<br />Know when to back off.
          </h1>
          <p className="mt-6 max-w-[46ch] text-[18px] leading-relaxed text-ink-2">
            Cadence is a one-minute daily tracker for athletes. It reads your sleep, soreness and training load, plans your day with alarms and to-dos, and tells you when to push and when to rest.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <PlayBadge />
            <Link href="/today" className="inline-flex h-[60px] items-center rounded-[14px] border border-line bg-card px-5 text-[15px] font-semibold hover:border-line-strong">
              Try it in your browser
            </Link>
          </div>
          <p className="mt-4 text-[14px] text-ink-3">{TRIAL_DAYS} days of Pro free. No card needed.</p>
        </div>

        <div className="relative mx-auto w-full max-w-[420px]">
          {/* running-track backdrop */}
          <svg viewBox="0 0 420 520" className="absolute -inset-x-16 top-10 -z-0 h-[520px] w-[calc(100%+8rem)]" aria-hidden preserveAspectRatio="none">
            <path d="M0 520 Q140 200 420 170 L420 520 Z" fill="var(--color-accent)" opacity="0.13" />
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={`M${-20 + i * 36} 520 Q${150 + i * 14} ${210 + i * 26} 440 ${180 + i * 30}`} stroke="var(--color-accent)" strokeWidth="2.5" fill="none" opacity="0.4" strokeDasharray={i % 2 ? "8 10" : undefined} />
            ))}
          </svg>
          <Phone src="/landing/today.png" alt="The Today screen in Cadence: greeting, readiness verdict, quick check-in and up-next alarms" priority className="relative mx-auto w-[min(78vw,320px)] rotate-[3deg]" />
          <Mascot pose="wave" size={150} className="absolute -left-2 bottom-6 sm:-left-10" title="Kip, the Cadence mascot" />
        </div>
      </section>

      {/* features */}
      <section id="features" className="border-y border-line bg-card">
        <div className="mx-auto max-w-[1180px] px-5 py-20 sm:px-8 lg:py-28">
          <h2 className="display max-w-[18ch] text-[40px] leading-[1.02] sm:text-[56px]">Everything an athlete checks in a day.</h2>
          <div className="mt-12 grid gap-x-10 gap-y-12 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <div key={f.title} className="flex gap-5">
                <Mascot pose={f.pose} size={96} className="-mt-3" />
                <div>
                  <h3 className="text-[20px] font-bold leading-snug">{f.title}</h3>
                  <p className="mt-2 max-w-[44ch] text-[16px] leading-relaxed text-ink-2">{f.body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-20 grid items-center gap-12 lg:grid-cols-2">
            <div className="relative mx-auto h-[500px] w-full max-w-[460px] sm:h-[600px]">
              <Phone src="/landing/plan.png" alt="The Plan screen with to-dos, reminders and alarms" className="absolute left-0 top-0 w-[200px] -rotate-[4deg] sm:w-[260px]" />
              <Phone src="/landing/training.png" alt="The Training screen showing this week's load against the four-week average" className="absolute right-0 top-16 w-[200px] rotate-[4deg] sm:w-[260px]" />
            </div>
            <div>
              <h3 className="display text-[34px] leading-tight sm:text-[42px]">Built on sports science, not streaks for their own sake.</h3>
              <ul className="mt-6 space-y-4 text-[16px] leading-relaxed text-ink-2">
                <li><span className="font-semibold text-ink">Readiness from the Hooper Index.</span> Sleep, stress, fatigue and soreness against your own baseline.</li>
                <li><span className="font-semibold text-ink">Load from session RPE.</span> Minutes times effort, with the 0.8 to 1.3 workload sweet spot marked.</li>
                <li><span className="font-semibold text-ink">A physio alert that won't let you ignore pain.</span> Anything at 6 out of 10, or around for more than five days, gets flagged, with a one-page report your physio can read in a minute.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* pricing */}
      <section id="pricing" className="mx-auto max-w-[1180px] px-5 py-20 sm:px-8 lg:py-28">
        <h2 className="display text-[40px] leading-none sm:text-[56px]">Free to use. ₹{PRO_PRICE_INR} for the coach.</h2>
        <p className="mt-4 max-w-[52ch] text-[17px] text-ink-2">Every new athlete gets {TRIAL_DAYS} days of Pro. After that, Basic stays free and your history stays yours.</p>
        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <PlanCard name="Basic" price="Free" note="Everything you need to log your day." items={FREE_FEATURES} />
          <PlanCard name="Pro" price={`₹${PRO_PRICE_INR}`} per="a month" note="The coach, the load chart and the physio report." items={PRO_FEATURES} dark />
        </div>
      </section>

      {/* final download */}
      <section className="mx-auto max-w-[1180px] px-5 pb-16 sm:px-8">
        <div className="relative overflow-hidden rounded-[32px] bg-ink px-7 py-12 text-on-ink sm:px-14 sm:py-16">
          <div className="relative z-10 max-w-[30ch]">
            <h2 className="display text-[40px] leading-[1.02] sm:text-[54px]">Your next session starts with a check-in.</h2>
            <p className="mt-4 text-[17px] text-on-ink/70">Download Cadence, set tomorrow&apos;s wake-up alarm, and let Kip handle the rest.</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <PlayBadge />
              <Link href="/today" className="text-[15px] font-semibold text-on-ink/80 underline-offset-4 hover:text-on-ink hover:underline">Or use the web app</Link>
            </div>
          </div>
          <Mascot pose="cheer" size={260} className="absolute -bottom-6 right-2 hidden opacity-95 md:block lg:right-16" />
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-4 pt-10 text-[13px] text-ink-3">
          <Wordmark />
          <p>Cadence tracks training and wellbeing. It doesn&apos;t diagnose. See a physio or doctor for injuries.</p>
        </footer>
      </section>
    </div>
  );
}

function PlanCard({ name, price, per, note, items, dark }: { name: string; price: string; per?: string; note: string; items: string[]; dark?: boolean }) {
  return (
    <div className={dark ? "rounded-[24px] bg-ink p-7 text-on-ink" : "rounded-[24px] border border-line bg-card p-7"}>
      <h3 className="text-[18px] font-bold">{name}</h3>
      <p className={dark ? "mt-1 text-[15px] text-on-ink/65" : "mt-1 text-[15px] text-ink-2"}>{note}</p>
      <div className="mt-5 flex items-baseline gap-2">
        <span className="num display text-[56px] leading-none">{price}</span>
        {per && <span className={dark ? "text-on-ink/65" : "text-ink-2"}>{per}</span>}
      </div>
      <ul className="mt-6 space-y-2.5">
        {items.map((i) => (
          <li key={i} className="flex gap-2.5 text-[15px] leading-snug">
            <Check className={dark ? "mt-0.5 size-4 shrink-0 text-accent" : "mt-0.5 size-4 shrink-0 text-go"} strokeWidth={2.4} />{i}
          </li>
        ))}
      </ul>
    </div>
  );
}
