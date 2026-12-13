"use client";
import Link from "next/link";
import { useState } from "react";
import { Mascot } from "@/components/mascot";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/controls";
import { cn } from "@/lib/cn";
import { useStore } from "@/lib/store";
import { STARTER_HABITS } from "@/components/habits/tracker";

const YEAR = new Date().getFullYear();

/**
 * First screen of the app: the athlete's age, and for under-18s a parent or guardian's agreement
 * before anything is saved about them. Under-13s can't use Cadence on their own.
 */
export function ConsentGate() {
  const profile = useStore((s) => s.profile);
  const update = useStore((s) => s.updateProfile);
  const [fullName, setFullName] = useState("");
  const [year, setYear] = useState<number | null>(profile.birth_year ?? null);
  const [yearText, setYearText] = useState(profile.birth_year ? String(profile.birth_year) : "");
  const startFresh = useStore((s) => s.startFresh);
  const [step, setStep] = useState<"age" | "parent" | "habits">(profile.birth_year ? "parent" : "age");
  const [pending, setPending] = useState<Partial<typeof profile>>({});
  const [picked, setPicked] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const addPicked = (t: string) => { const v = t.trim(); if (v && picked.length < 5 && !picked.includes(v)) setPicked([...picked, v]); setDraft(""); };
  const finish = async (fresh: boolean) => {
    if (fresh) await startFresh(picked.map((title) => ({ title, category: STARTER_HABITS.find((h) => h.title === title)?.category ?? null })));
    update({ ...pending, ...(fresh ? { affirmation_text: "" } : {}) }); // saving the age and consent closes this screen
  };
  const [name, setName] = useState(profile.guardian_name ?? "");
  const [contact, setContact] = useState(profile.guardian_contact ?? "");
  const [agree, setAgree] = useState(false);
  const [coach, setCoach] = useState(false);
  const age = year ? YEAR - year : null;
  const first = (fullName.trim() || profile.full_name).split(" ")[0] || "the athlete";

  return (
    <div className="fixed inset-0 z-[90] overflow-y-auto bg-canvas">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col gap-0 px-5 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[calc(2.5rem+env(safe-area-inset-top))]">
        <Mascot pose="wave" size={88} />
        {step === "age" ? (
          <>
            <h1 className="display mt-6 text-[34px] leading-tight">Welcome to Cadence.</h1>
            <p className="mt-2 text-[16px] text-ink-2">Under 5 minutes a day: check in, tick your habits, log training. First, a little about you.</p>
            <label className="mt-6 block">
              <span className="text-[14px] font-medium">Your name</span>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="e.g. Amit Sharma" autoComplete="name"
                className="mt-1.5 h-14 w-full rounded-[14px] border border-line bg-card px-4 text-[18px] outline-none placeholder:text-ink-3 focus:border-ink" />
            </label>
            <label className="mt-4 block">
              <span className="flex items-baseline justify-between text-[14px] font-medium">
                Year you were born
                {age !== null && age >= 13 && <span className="num text-[13px] font-normal text-ink-2">{age} years old</span>}
              </span>
              <input value={yearText} onChange={(e) => {
                  const v = e.target.value.replace(/\D/g, "").slice(0, 4);
                  setYearText(v);
                  const n = Number(v);
                  setYear(v.length === 4 && n >= YEAR - 100 && n <= YEAR - 5 ? n : null);
                }}
                placeholder="e.g. 2002" inputMode="numeric" autoComplete="bday-year" maxLength={4}
                className="num mt-1.5 h-14 w-full rounded-[14px] border border-line bg-card px-4 text-[18px] tracking-wide outline-none placeholder:text-ink-3 focus:border-ink" />
            </label>
            {yearText.length === 4 && year === null && (
              <p className="mt-2 text-[13px] text-stop">Check the year, for example 2002.</p>
            )}
            {age !== null && age < 13 && (
              <p className="mt-3 rounded-[12px] bg-stop-soft p-3 text-[14px] text-stop">Cadence is for athletes aged 13 and over. Ask your parent or coach about other ways to track training.</p>
            )}
            <Button size="lg" className="mt-auto w-full" disabled={age === null || age < 13 || !fullName.trim()} onClick={() => {
              const base = { full_name: fullName.trim(), birth_year: year };
              if (age! >= 18) { setPending({ ...base, coach_ai_allowed: profile.coach_ai_allowed ?? true }); setStep("habits"); }
              else { setPending(base); setStep("parent"); }
            }}>Continue</Button>
          </>
        ) : step === "habits" ? (
          <>
            <h1 className="display mt-6 text-[30px] leading-tight">What will you do every day?</h1>
            <p className="mt-2 text-[15px] text-ink-2">Write up to 5 habits in your own words. You can change them any time.</p>

            {picked.length > 0 && (
              <ul className="mt-5 divide-y divide-line rounded-[16px] border border-line bg-card">
                {picked.map((t) => (
                  <li key={t} className="flex items-center gap-3 py-3 pl-4 pr-2">
                    <span className="min-w-0 flex-1 text-[15px]">{t}</span>
                    <button type="button" onClick={() => setPicked(picked.filter((x) => x !== t))} aria-label={`Remove ${t}`}
                      className="grid size-8 place-items-center rounded-full text-[18px] text-ink-2 hover:bg-ink/5">×</button>
                  </li>
                ))}
              </ul>
            )}

            {picked.length < 5 && (
              <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); addPicked(draft); }}>
                <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={picked.length ? "Another habit" : "e.g. 100 skipping jumps"} aria-label="New habit"
                  className="h-12 min-w-0 flex-1 rounded-[14px] border border-line bg-card px-4 text-[16px] outline-none placeholder:text-ink-3 focus:border-ink" />
                <Button type="submit" size="lg" variant="outline" disabled={!draft.trim()}>Add</Button>
              </form>
            )}

            {STARTER_HABITS.some((h) => !picked.includes(h.title)) && picked.length < 5 && (
              <div className="mt-4">
                <p className="text-[13px] text-ink-2">Or tap a suggestion</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {STARTER_HABITS.filter((h) => !picked.includes(h.title)).map((h) => (
                    <button key={h.title} type="button" onClick={() => addPicked(h.title)}
                      className="h-10 rounded-full border border-dashed border-line-strong px-4 text-[14px] font-medium hover:border-ink">+ {h.title}</button>
                  ))}
                </div>
              </div>
            )}

            <Button size="lg" className="mt-auto w-full" disabled={picked.length < 1} onClick={() => void finish(true)}>
              {picked.length ? `Start with ${picked.length} habit${picked.length === 1 ? "" : "s"}` : "Add at least one habit"}
            </Button>
            <button onClick={() => void finish(false)} className="mx-auto mt-3 py-2 text-[13px] text-ink-2">Keep the sample data to look around first</button>
          </>
        ) : (
          <>
            <h1 className="display mt-6 text-[30px] leading-tight">Hand the phone to a parent or guardian.</h1>
            <p className="mt-2 text-[15px] text-ink-2">
              {first} is under 18, so we need a parent or guardian to agree before Cadence saves anything about them.
            </p>
            <div className="mt-5 rounded-[16px] border border-line bg-card p-4 text-[14px] leading-relaxed text-ink-2">
              <p className="font-semibold text-ink">What Cadence saves</p>
              <p className="mt-1">Morning check-ins (sleep, soreness, mood), habits, training sessions and pain notes. No ads, no tracking, nothing sold. You can delete it all from Profile at any time.</p>
            </div>
            <label className="mt-5 block">
              <span className="text-[14px] font-medium">Parent or guardian&apos;s name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name"
                className="mt-1.5 h-12 w-full rounded-[12px] border border-line bg-card px-3.5 text-[16px] outline-none focus:border-ink" />
            </label>
            <label className="mt-3 block">
              <span className="text-[14px] font-medium">Phone or email</span>
              <input value={contact} onChange={(e) => setContact(e.target.value)} inputMode="email"
                className="mt-1.5 h-12 w-full rounded-[12px] border border-line bg-card px-3.5 text-[16px] outline-none focus:border-ink" />
            </label>
            <div className="mt-4 flex items-center justify-between gap-3 rounded-[16px] border border-line bg-card p-4">
              <div>
                <div className="text-[15px] font-medium">Allow the AI coach</div>
                <div className="text-[13px] text-ink-2">A chat that answers training, food and recovery questions. You can change this later in Profile.</div>
              </div>
              <Switch checked={coach} onChange={setCoach} label="Allow the AI coach" />
            </div>
            <button type="button" onClick={() => setAgree(!agree)} aria-pressed={agree}
              className="mt-4 flex items-start gap-3 text-left text-[14px] leading-snug">
              <span className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-[7px] border-[1.5px]", agree ? "border-accent bg-accent text-white" : "border-line-strong bg-card")}>
                {agree && <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </span>
              <span>I&apos;m {first}&apos;s parent or guardian and I agree to Cadence saving this data as described in the <Link href="/privacy/" className="underline">Privacy Policy</Link>.</span>
            </button>
            <Button size="lg" className="mt-8 w-full" disabled={!agree || !name.trim() || !contact.trim()} onClick={() => {
              setPending({ ...pending, birth_year: pending.birth_year ?? year, guardian_name: name.trim(), guardian_contact: contact.trim(), guardian_consent_at: new Date().toISOString(), coach_ai_allowed: coach });
              setStep("habits");
            }}>
              Agree and start
            </Button>
            <button onClick={() => setStep("age")} className="mx-auto mt-3 py-2 text-[13px] text-ink-2">Change year of birth</button>
          </>
        )}
      </div>
    </div>
  );
}
