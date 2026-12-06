"use client";
import { create } from "zustand";

export type SheetKind = "checkin" | "session" | "pain" | "note" | "profile" | "block" | "goal" | null;

export interface Ringing { kind: "block" | "todo"; id: string; title: string; time: string; date?: string; category?: string }

interface OpenOpts { painPart?: string | null; blockId?: string | null; blockStart?: string | null; goalId?: string | null }

interface UI {
  sheet: SheetKind;
  painPart: string | null; // pre-selected body region for the pain sheet
  blockId: string | null; // block being edited (null = new)
  blockStart: string | null; // start time for a new block, from tapping the timeline
  goalId: string | null; // goal being edited (null = new)
  coachOpen: boolean;
  toast: { id: number; text: string } | null;
  ringing: Ringing[];
  open: (s: Exclude<SheetKind, null>, opts?: OpenOpts) => void;
  close: () => void;
  setCoach: (v: boolean) => void;
  notify: (text: string) => void;
  ring: (r: Ringing) => void;
  hush: (id: string) => void;
}

export const useUI = create<UI>((set) => ({
  sheet: null,
  painPart: null,
  blockId: null,
  blockStart: null,
  goalId: null,
  coachOpen: false,
  toast: null,
  ringing: [],
  open: (sheet, o) => set({ sheet, painPart: o?.painPart ?? null, blockId: o?.blockId ?? null, blockStart: o?.blockStart ?? null, goalId: o?.goalId ?? null }),
  close: () => set({ sheet: null }),
  setCoach: (coachOpen) => set({ coachOpen }),
  notify: (text) => {
    const id = Date.now();
    set({ toast: { id, text } });
    setTimeout(() => set((s) => (s.toast?.id === id ? { toast: null } : s)), 2600);
  },
  ring: (r) => set((s) => (s.ringing.some((x) => x.id === r.id) ? s : { ringing: [...s.ringing, r] })),
  hush: (id) => set((s) => ({ ringing: s.ringing.filter((x) => x.id !== id) })),
}));
