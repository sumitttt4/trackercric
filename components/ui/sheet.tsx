"use client";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "framer-motion";
import { X } from "@/components/ui/icons";
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { SPRING, cn } from "@/lib/cn";

/** Bottom sheet on mobile, side panel on desktop. Drag down to dismiss on touch. */
export function Sheet({ open, onClose, title, description, children, wide }: {
  open: boolean; onClose: () => void; title: string; description?: string; children: React.ReactNode; wide?: boolean;
}) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const controls = useDragControls();

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => panel.current?.querySelector<HTMLElement>("[data-autofocus], button, input, textarea")?.focus(), 60);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      clearTimeout(t);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-stretch md:justify-end" role="dialog" aria-modal="true" aria-labelledby={id}>
          <motion.div
            className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={panel}
            className={cn(
              "relative flex max-h-[calc(100dvh-max(2rem,env(safe-area-inset-top)+0.75rem))] w-full flex-col overflow-hidden rounded-t-[28px] border border-line bg-canvas shadow-[0_-12px_40px_-12px_rgba(20,20,19,0.18)]",
              "md:m-3 md:max-h-none md:rounded-[24px] md:shadow-[0_24px_60px_-20px_rgba(20,20,19,0.25)]",
              wide ? "md:w-[560px]" : "md:w-[440px]",
            )}
            initial={reduce ? { opacity: 0 } : { y: "100%" }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: "100%" }}
            transition={SPRING}
            drag={reduce ? false : "y"}
            dragListener={false}
            dragControls={controls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => (i.offset.y > 120 || i.velocity.y > 600) && onClose()}
          >
            <div className="shrink-0 touch-none pt-2.5 md:hidden" onPointerDown={(e) => controls.start(e)}>
              <div className="mx-auto h-1 w-10 rounded-full bg-line-strong" />
            </div>
            <header onPointerDown={(e) => { if (!(e.target as HTMLElement).closest("button")) controls.start(e); }} className="flex shrink-0 items-start justify-between gap-4 px-5 pb-3 pt-4 sm:px-6 md:pt-6">
              <div>
                <h2 id={id} className="display text-[28px] leading-tight">{title}</h2>
                {description && <p className="mt-1 text-sm text-ink-2">{description}</p>}
              </div>
              <button onClick={onClose} aria-label="Close" className="-mr-2 grid size-9 place-items-center rounded-full text-ink-2 hover:bg-ink/5 hover:text-ink">
                <X className="size-5" />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
