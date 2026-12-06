import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * An Android handset around a real screenshot: flat graphite frame with an even bezel, a centred
 * punch-hole camera, an Android status bar, the gesture pill, and power and volume keys on the right.
 * Everything inside scales with the phone's width (container units).
 */
export function Phone({ src, alt, className, priority }: { src: string; alt: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn("@container relative aspect-[9/19.5]", className)}>
      {/* side keys */}
      <span aria-hidden className="absolute -right-[1.1cqw] top-[22%] h-[7%] w-[1.6cqw] rounded-r-[1cqw] bg-[#3a3a37]" />
      <span aria-hidden className="absolute -right-[1.1cqw] top-[33%] h-[13%] w-[1.6cqw] rounded-r-[1cqw] bg-[#3a3a37]" />

      <div className="relative size-full rounded-[11cqw] bg-[linear-gradient(145deg,#4a4a46,#1e1e1c_45%,#33332f)] p-[0.9cqw] shadow-[0_40px_80px_-36px_rgba(20,20,19,0.5)]">
        <div className="relative size-full rounded-[10.2cqw] bg-[#0b0b0a] p-[2.6cqw]">
          <div className="relative flex size-full flex-col overflow-hidden rounded-[7.8cqw] bg-canvas">
            <div aria-hidden className="relative flex h-[8.5cqw] shrink-0 items-center justify-between px-[6cqw] text-[3.3cqw] font-semibold text-ink">
              <span className="num">9:41</span>
              <span className="absolute left-1/2 top-1/2 size-[3.6cqw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0b0b0a] ring-[0.6cqw] ring-[#1d1d1b]" />
              <span className="flex items-center gap-[1.3cqw]">
                <svg viewBox="0 0 16 12" className="h-[2.8cqw] w-auto fill-current"><path d="M8 11.5 0 3.3a11.4 11.4 0 0 1 16 0z" /></svg>
                <svg viewBox="0 0 14 14" className="h-[2.8cqw] w-auto fill-current"><path d="M14 0v14H0z" /></svg>
                <span className="flex h-[2.8cqw] w-[5.2cqw] items-center rounded-[0.6cqw] border-[0.35cqw] border-current p-[0.35cqw]">
                  <span className="h-full w-[78%] rounded-[0.2cqw] bg-current" />
                </span>
              </span>
            </div>
            <div className="relative min-h-0 flex-1">
              <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 320px, 70vw" className="object-cover object-top" priority={priority} />
            </div>
            <span aria-hidden className="absolute bottom-[1.8cqw] left-1/2 h-[1.1cqw] w-[30%] -translate-x-1/2 rounded-full bg-ink/70" />
          </div>
        </div>
      </div>
    </div>
  );
}
