"use client";
import { create } from "zustand";

export type SheetKind = "checkin" | "session" | "pain" | "note" | "profile" | null;

interface UI {
  sheet: SheetKind;
  painPart: string | null; // pre-selected body region for the pain sheet
  coachOpen: boolean;
  toast: { id: number; text: string } | null;
  open: (s: Exclude<SheetKind, null>, opts?: { painPart?: string | null }) => void;
  close: () => void;
  setCoach: (v: boolean) => void;
  notify: (text: string) => void;
}

export const useUI = create<UI>((set) => ({
  sheet: null,
  painPart: null,
  coachOpen: false,
  toast: null,
  open: (sheet, opts) => set({ sheet, painPart: opts?.painPart ?? null }),
  close: () => set({ sheet: null }),
  setCoach: (coachOpen) => set({ coachOpen }),
  notify: (text) => {
    const id = Date.now();
    set({ toast: { id, text } });
    setTimeout(() => set((s) => (s.toast?.id === id ? { toast: null } : s)), 2600);
  },
}));
