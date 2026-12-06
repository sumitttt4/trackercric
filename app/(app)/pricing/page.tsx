"use client";
import Link from "next/link";
import { TrackScene } from "@/components/mascot";
import { Check, Loader2 } from "@/components/ui/icons";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { useBilling, usePlan } from "@/lib/billing";
import { cn } from "@/lib/cn";
import { FREE_FEATURES, PRO_FEATURES, PRO_PRICE_INR, TRIAL_DAYS } from "@/lib/plan";
import { useUI } from "@/lib/ui";

export default function PricingPage() {
  return <Suspense><Pricing /></Suspense>;
}

function Pricing() {
  const plan = usePlan();
  const billing = useBilling((s) => s.billing);
  const checkout = useBilling((s) => s.checkout);
  const verify = useBilling((s) => s.verify);
  const notify = useUI((s) => s.notify);
  const params = useSearchParams();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const checked = useRef(false);

  // Back from Dodo checkout: confirm the subscription on the server before unlocking anything.
  useEffect(() => {
    if (checked.current || params.get("checkout") !== "done") return;
    checked.current = true;
    const sub = params.get("subscription_id");
    const status = params.get("status");
    (async () => {
      if (status && status !== "active" && status !== "succeeded") {
        setError("The payment didn't go through, so nothing was charged. You can try again.");
      } else if (sub) {
        setBusy(true);
        const r = await verify(sub);
        setBusy(false);
        if (r.error) setError(r.error); else notify("You're on Pro. Thanks for backing Cadence.");
      } else {
        await useBilling.getState().load(); // accounts: the webhook has written the plan
      }
      router.replace("/pricing");
    })();
  }, [params, verify, notify, router]);

  const start = async () => {
    setBusy(true); setError(null);
    const r = await checkout();
    if (r.error) { setError(r.error); setBusy(false); }
  };

  const usedDays = billing ? Math.min(TRIAL_DAYS, TRIAL_DAYS - plan.daysLeft) : 0;
  const status =
    plan.tier === "pro"
      ? plan.cancelling ? `Pro is cancelled and stays on until ${fmtDate(plan.renewsAt)}.` : `You're on Pro. Next renewal ${fmtDate(plan.renewsAt)}.`
      : plan.tier === "trial" ? `Day ${usedDays + 1} of your ${TRIAL_DAYS}-day Pro trial. No card needed.`
      : "Your trial has ended. Basic stays free, and your history is all still here.";

  return (
    <div className="space-y-8">
      <header className="flex items-end justify-between gap-4">
        <div className="pb-2">
          <h1 className="display text-[40px] leading-none sm:text-[48px]">Pricing</h1>
          <p className="mt-3 max-w-[56ch] text-[15px] text-ink-2">{status}</p>
        </div>
        <TrackScene className="hidden h-[150px] w-[340px] shrink-0 sm:block" />
      </header>

      {plan.tier === "trial" && (
        <div aria-label={`${plan.daysLeft} trial days left`} className="flex gap-1.5">
          {Array.from({ length: TRIAL_DAYS }, (_, i) => (
            <div key={i} className="flex-1">
              <div className={cn("h-2 rounded-full", i < usedDays ? "bg-accent" : i === usedDays ? "bg-accent/40" : "bg-line")} />
              <div className={cn("mt-1.5 text-[11px]", i === usedDays ? "font-semibold text-ink" : "text-ink-3")}>Day {i + 1}</div>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr]">
        <section className="panel flex flex-col p-6">
          <h2 className="text-[17px] font-bold">Basic</h2>
          <p className="mt-1 text-[14px] text-ink-2">Everything you need to log your day.</p>
          <div className="mt-5 flex items-baseline gap-1.5">
            <span className="num display text-[44px] leading-none">Free</span>
          </div>
          <ul className="mt-6 space-y-2.5">
            {FREE_FEATURES.map((f) => <Feature key={f}>{f}</Feature>)}
          </ul>
          <p className="mt-auto pt-6 text-[13px] text-ink-3">{plan.tier === "free" ? "Your current plan." : "Where you land if you don't upgrade after the trial."}</p>
        </section>

        <section className="relative flex flex-col overflow-hidden rounded-[20px] bg-ink p-6 text-on-ink">
          <div className="flex items-center justify-between">
            <h2 className="text-[17px] font-bold">Pro</h2>
            {plan.tier !== "free" && (
              <span className="rounded-full bg-accent px-2.5 py-1 text-[12px] font-semibold text-white">{plan.tier === "pro" ? "Your plan" : "Trying now"}</span>
            )}
          </div>
          <p className="mt-1 text-[14px] text-on-ink/65">The coach, the load science and the physio hand-off.</p>
          <div className="mt-5 flex items-baseline gap-2">
            <span className="num display text-[72px] leading-[0.85]">₹{PRO_PRICE_INR}</span>
            <span className="text-[15px] text-on-ink/65">a month</span>
          </div>
          <ul className="mt-6 space-y-2.5">
            {PRO_FEATURES.map((f) => <Feature key={f} dark>{f}</Feature>)}
          </ul>
          <div className="mt-auto pt-7">
            {plan.tier === "pro" ? (
              <p className="text-[14px] text-on-ink/65">Manage or cancel from the link in your Dodo Payments receipt.</p>
            ) : (
              <>
                <button onClick={start} disabled={busy}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-[15px] font-semibold text-white transition-colors hover:bg-accent-deep disabled:opacity-70">
                  {busy && <Loader2 className="size-4 animate-spin" />}
                  {plan.tier === "trial" ? `Keep Pro for ₹${PRO_PRICE_INR} a month` : `Upgrade for ₹${PRO_PRICE_INR} a month`}
                </button>
                <p className="mt-2.5 text-center text-[12px] text-on-ink/55">Secure checkout by Dodo Payments. Cancel any time. By subscribing you agree to the <Link href="/terms/" className="underline underline-offset-2">Terms</Link> and <Link href="/refunds/" className="underline underline-offset-2">Refund policy</Link>.</p>
              </>
            )}
            {error && <p role="alert" className="mt-3 rounded-[12px] bg-stop-soft px-3 py-2 text-[13px] text-stop">{error}</p>}
          </div>
        </section>
      </div>

      <section className="grid gap-x-10 gap-y-5 border-t border-line pt-6 sm:grid-cols-2">
        <Faq q="What happens when the trial ends?">Pro features lock and you move to Basic. Nothing is deleted, and upgrading brings everything back.</Faq>
        <Faq q="How do I pay?">Checkout runs on Dodo Payments, which shows the payment methods available where you are. Prices are in rupees.</Faq>
        <Faq q="Which AI runs the coach?">Coach AI uses Google Gemini or xAI Grok. It only sees the numbers you log here, and it never diagnoses.</Faq>
        <Faq q="Can I cancel?">Yes. Pro stays on until the end of the month you paid for, then you&apos;re back on Basic.</Faq>
      </section>
    </div>
  );
}

function Feature({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <li className="flex gap-2.5 text-[14px] leading-snug">
      <Check className={cn("mt-0.5 size-4 shrink-0", dark ? "text-accent" : "text-go")} strokeWidth={2.4} />
      <span className={dark ? "text-on-ink" : undefined}>{children}</span>
    </li>
  );
}

function Faq({ q, children }: { q: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-[15px] font-semibold">{q}</h3>
      <p className="mt-1 max-w-[52ch] text-[14px] leading-relaxed text-ink-2">{children}</p>
    </div>
  );
}

function fmtDate(iso: string | null) {
  return iso ? new Date(iso).toLocaleDateString([], { day: "numeric", month: "long" }) : "soon";
}
