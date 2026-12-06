"use client";
import { motion } from "framer-motion";
import { SPRING, cn } from "@/lib/cn";

/** Segmented control with a shared-layout indicator. */
export function Segmented<T extends string>({ value, onChange, options, id, className }: {
  value: T; onChange: (v: T) => void; options: Array<{ value: T; label: React.ReactNode }>; id: string; className?: string;
}) {
  return (
    <div role="tablist" className={cn("inline-flex rounded-full border border-line bg-card p-1", className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value} role="tab" aria-selected={active} onClick={() => onChange(o.value)}
            className={cn("relative h-8 rounded-full px-3.5 text-[13px] font-medium transition-colors", active ? "text-on-ink" : "text-ink-2 hover:text-ink")}
          >
            {active && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-full bg-ink" transition={SPRING} />}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Discrete 1…N scale with end labels, used for Hooper items, RPE and severity. */
export function Scale({ label, value, onChange, min = 1, max = 7, low, high, tone }: {
  label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; low: string; high: string;
  tone?: (v: number) => string;
}) {
  const steps = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <fieldset className="py-3">
      <div className="flex items-baseline justify-between">
        <legend className="text-[15px] font-medium">{label}</legend>
        <span className="num text-[15px]">{value}</span>
      </div>
      <div className="mt-2.5 flex gap-1.5" role="radiogroup" aria-label={label}>
        {steps.map((s) => {
          const active = s === value;
          return (
            <motion.button
              key={s} type="button" role="radio" aria-checked={active} aria-label={`${s}`}
              onClick={() => onChange(s)} whileTap={{ scale: 0.88 }} transition={SPRING}
              className={cn(
                "num h-10 flex-1 rounded-[10px] border text-[13px] transition-colors",
                active ? "border-transparent" : s < value ? "border-line bg-card-warm text-ink-2" : "border-line bg-card text-ink-3 hover:border-line-strong",
              )}
              style={active ? (() => { const bg = tone ? tone(s) : "var(--color-ink)"; return { background: bg, color: bg === "var(--color-ink)" ? "var(--color-on-ink)" : "#fff" }; })() : undefined}
            >
              {s}
            </motion.button>
          );
        })}
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-ink-2"><span>{low}</span><span>{high}</span></div>
    </fieldset>
  );
}

export function Chips<T extends string>({ value, onChange, options, label }: {
  value: T | null; onChange: (v: T) => void; options: Array<{ value: T; label: string }>; label: string;
}) {
  return (
    <div className="py-3">
      <div className="text-[15px] font-medium">{label}</div>
      <div className="mt-2.5 flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <motion.button
            key={o.value} type="button" role="radio" aria-checked={value === o.value} whileTap={{ scale: 0.94 }}
            onClick={() => onChange(o.value)}
            className={cn("h-9 rounded-full border px-4 text-[13px] font-medium transition-colors",
              value === o.value ? "border-ink bg-ink text-on-ink" : "border-line bg-card text-ink hover:border-line-strong")}
          >
            {o.label}
          </motion.button>
        ))}
      </div>
    </div>
  );
}

export function TextField({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block py-3">
      <span className="text-[15px] font-medium">{label}</span>
      <input {...props} className={cn("mt-2 h-11 w-full rounded-[12px] border border-line bg-card px-3.5 text-[15px] outline-none placeholder:text-ink-3 focus:border-ink", props.className)} />
    </label>
  );
}

export function TextArea({ label, ...props }: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className="block py-3">
      <span className="text-[15px] font-medium">{label}</span>
      <textarea {...props} className="mt-2 min-h-24 w-full resize-none rounded-[12px] border border-line bg-card px-3.5 py-3 text-[15px] outline-none placeholder:text-ink-3 focus:border-ink" />
    </label>
  );
}

export function PanelHeader({ title, children, sub }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
        {sub && <p className="mt-0.5 text-[13px] text-ink-2">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}
      className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", checked ? "bg-accent" : "bg-line-strong")}>
      <motion.span layout transition={SPRING} className={cn("absolute top-1 size-5 rounded-full bg-white shadow-sm", checked ? "right-1" : "left-1")} />
    </button>
  );
}
