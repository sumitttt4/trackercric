import type { ISODate } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export function toISO(d: Date): ISODate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromISO(s: ISODate): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function today(): ISODate {
  return toISO(new Date());
}

export function addDays(s: ISODate, n: number): ISODate {
  const d = fromISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86_400_000);
}

/** Inclusive list of ISO dates ending at `end`, `count` long, oldest first. */
export function range(end: ISODate, count: number): ISODate[] {
  return Array.from({ length: count }, (_, i) => addDays(end, i - count + 1));
}

export function daysInMonth(s: ISODate): number {
  const d = fromISO(s);
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
}

export function monthDates(s: ISODate): ISODate[] {
  const d = fromISO(s);
  const n = daysInMonth(s);
  return Array.from({ length: n }, (_, i) => toISO(new Date(d.getFullYear(), d.getMonth(), i + 1)));
}

export function fmt(s: ISODate, opts: Intl.DateTimeFormatOptions): string {
  return fromISO(s).toLocaleDateString("en-GB", opts);
}

export const fmtShort = (s: ISODate) => fmt(s, { day: "numeric", month: "short" });
export const fmtWeekday = (s: ISODate) => fmt(s, { weekday: "short" });
export const fmtLong = (s: ISODate) => fmt(s, { weekday: "long", day: "numeric", month: "long" });

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}
