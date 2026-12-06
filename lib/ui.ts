"use client";
import { create } from "zustand";

export type SheetKind = "checkin" | "session" | "pain" | "note" | "profile" | "alarm" | null;

export interface Ringing { kind: "alarm" | "todo"; id: string; title: string; time: string }

interface UI {
  sheet: SheetKind;
  painPart: string | null; // pre-selected body region for the pain sheet
  alarmId: string | null; // alarm being edited (null = new)
  coachOpen: boolean;
  toast: { id: number; text: string } | null;
  ringing: Ringing[];
  open: (s: Exclude<SheetKind, null>, opts?: { painPart?: string | null; alarmId?: string | null }) => void;
  close: () => void;
  setCoach: (v: boolean) => void;
  notify: (text: string) => void;
  ring: (r: Ringing) => void;
  hush: (id: string) => void;
}

export const useUI = create<UI>((set) => ({
  sheet: null,
  painPart: null,
  alarmId: null,
  coachOpen: false,
  toast: null,
  ringing: [],
  open: (sheet, opts) => set({ sheet, painPart: opts?.painPart ?? null, alarmId: opts?.alarmId ?? null }),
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
