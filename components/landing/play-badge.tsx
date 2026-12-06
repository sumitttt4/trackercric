import { cn } from "@/lib/cn";

export const PLAY_STORE_URL = process.env.NEXT_PUBLIC_PLAY_STORE_URL || "";

/** The Google Play mark, for linking to the app's Play listing. */
function PlayGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 30" className={className} aria-hidden>
      <path d="M1.2 1.1C.8 1.6.6 2.2.6 3v24c0 .8.2 1.4.6 1.9L14.6 15 1.2 1.1Z" fill="#4285F4" />
      <path d="M19.1 19.6 14.6 15l4.5-4.6 5.4 3.1c1.5.9 1.5 2.3 0 3.1l-5.4 3Z" fill="#FBBC04" />
      <path d="M19.1 19.6 14.6 15 1.2 28.9c.5.5 1.3.6 2.2.1l15.7-9.4Z" fill="#EA4335" />
      <path d="M19.1 10.4 3.4 1C2.5.5 1.7.6 1.2 1.1L14.6 15l4.5-4.6Z" fill="#34A853" />
    </svg>
  );
}

/** Google Play download button. Until NEXT_PUBLIC_PLAY_STORE_URL is set it says the app is coming soon. */
export function PlayBadge({ className, size = "lg" }: { className?: string; size?: "sm" | "lg" }) {
  const big = size === "lg";
  const inner = (
    <>
      <PlayGlyph className={big ? "h-8 w-7" : "h-6 w-5"} />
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
