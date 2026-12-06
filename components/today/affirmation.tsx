"use client";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { SPRING, cn } from "@/lib/cn";
import { useStore } from "@/lib/store";
import { useUI } from "@/lib/ui";

export function Affirmation() {
  const profile = useStore((s) => s.profile);
  const open = useUI((s) => s.open);
  const [expanded, setExpanded] = useState(true);
  useEffect(() => { setExpanded(localStorage.getItem("cadence-affirmation") !== "collapsed"); }, []);
  const toggle = () => {
    setExpanded((e) => { localStorage.setItem("cadence-affirmation", e ? "collapsed" : "open"); return !e; });
  };
  const text = profile.affirmation_text.replace(/^I am\s*/i, "");

  return (
    <section className="overflow-hidden rounded-[20px] border border-line bg-card-warm">
      <button onClick={toggle} aria-expanded={expanded} className="flex w-full items-center justify-between px-5 py-3 text-left">
        <span className="text-[13px] text-ink-2">{expanded ? "Your identity anchor" : <>I am <span className="text-ink">{text.length > 48 ? text.slice(0, 48) + "…" : text}</span></>}</span>
        <ChevronDown className={cn("size-4 text-ink-2 transition-transform", expanded && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING}>
            <div className="flex items-stretch gap-4 px-5 pb-5">
              <button onClick={() => open("profile")} aria-label="Change photo"
                className="relative w-24 shrink-0 overflow-hidden rounded-[14px] border border-line bg-[repeating-linear-gradient(135deg,#f1ede6_0_6px,#faf7f2_6px_12px)] sm:w-32">
                {profile.affirmation_image_url
                  ? <img src={profile.affirmation_image_url} alt="Your affirmation photo" className="absolute inset-0 size-full object-cover" />
                  : <span className="absolute inset-0 grid place-items-center px-2 text-center text-[11px] leading-tight text-ink-2">Add a photo of you at your best</span>}
              </button>
              <div className="flex min-w-0 flex-1 flex-col justify-center">
                <p className="serif text-[26px] leading-[1.15] text-ink sm:text-[32px]">
                  <span className="italic text-accent">I am</span> {text}
                </p>
                <button onClick={() => open("profile")} className="mt-3 inline-flex items-center gap-1.5 self-start text-[12px] text-ink-2 hover:text-ink">
                  <Pencil className="size-3" /> Edit
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
