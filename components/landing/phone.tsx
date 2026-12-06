import Image from "next/image";
import { cn } from "@/lib/cn";

/** A plain phone frame around a real screenshot of the app. */
export function Phone({ src, alt, className, priority }: { src: string; alt: string; className?: string; priority?: boolean }) {
  return (
    <div className={cn("relative aspect-[390/844] rounded-[44px] border border-line-strong bg-[#0d0d0c] p-[9px] shadow-[0_40px_80px_-40px_rgba(20,20,19,0.45)]", className)}>
      <div className="relative size-full overflow-hidden rounded-[36px] bg-canvas">
        <Image src={src} alt={alt} fill sizes="(min-width: 1024px) 320px, 70vw" className="object-cover object-top" priority={priority} />
      </div>
      <div className="absolute left-1/2 top-[18px] h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-[#0d0d0c]" />
    </div>
  );
}
