import { cn } from "@/lib/cn";

export const PLAY_STORE_URL = process.env.NEXT_PUBLIC_PLAY_STORE_URL || "";

function PlayGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M6 3.8v16.4c0 .8.9 1.3 1.6.9l13-8.2c.6-.4.6-1.4 0-1.8l-13-8.2C6.9 2.5 6 3 6 3.8Z" fill="currentColor" />
    </svg>
  );
}

/** Google Play download button. Until NEXT_PUBLIC_PLAY_STORE_URL is set it says the app is coming soon. */
export function PlayBadge({ className, size = "lg" }: { className?: string; size?: "sm" | "lg" }) {
  const big = size === "lg";
  const inner = (
    <>
      <PlayGlyph className={big ? "size-7" : "size-5"} />
      <span className="flex flex-col text-left leading-none">
        <span className={cn("text-white/70", big ? "text-[11px]" : "text-[10px]")}>{PLAY_STORE_URL ? "Get it on" : "Coming soon on"}</span>
        <span className={cn("mt-0.5 font-bold tracking-[-0.01em]", big ? "text-[19px]" : "text-[15px]")}>Google Play</span>
      </span>
    </>
  );
  const cls = cn(
    "inline-flex items-center gap-2.5 rounded-[14px] border border-white/15 bg-[#0d0d0c] text-white transition-transform",
    big ? "h-[60px] px-5" : "h-11 px-3.5",
    PLAY_STORE_URL ? "hover:-translate-y-0.5" : "cursor-default opacity-90",
    className,
  );
  return PLAY_STORE_URL
    ? <a href={PLAY_STORE_URL} target="_blank" rel="noopener noreferrer" className={cls} aria-label="Download Cadence on Google Play">{inner}</a>
    : <span className={cls} aria-label="Cadence is coming soon on Google Play">{inner}</span>;
}
