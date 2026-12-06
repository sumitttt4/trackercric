/** Clock helpers for alarms and timed to-dos (HH:MM, 24h, local time). */
export const toMinutes = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + (m || 0); };
export const nowMinutes = (d = new Date()) => d.getHours() * 60 + d.getMinutes();

export function fmtTime(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function fmtIn(ms: number) {
  const min = Math.max(0, Math.round(ms / 60000));
  if (min < 1) return "now";
  if (min < 60) return `in ${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  if (h >= 24) return `in ${Math.round(h / 24)} day${h >= 48 ? "s" : ""}`;
  return r ? `in ${h} h ${r} min` : `in ${h} h`;
}

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function repeatLabel(days: number[]) {
  if (!days.length) return "Once";
  const s = [...days].sort();
  if (s.length === 7) return "Every day";
  if (s.join() === "1,2,3,4,5") return "Weekdays";
  if (s.join() === "0,6") return "Weekends";
  if (s.join() === "1,2,3,4,5,6") return "Mon to Sat";
  return s.map((d) => DAY[d]).join(", ");
}

/** Parse "8pm", "8:30 pm", "20:15", "6.30am" into HH:MM. */
export function parseClock(text: string): string | null {
  for (const m of text.matchAll(/\b(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?(?![\w])/gi)) {
    let h = Number(m[1]);
    const min = Number(m[2] ?? 0);
    const ap = m[3]?.toLowerCase().replace(/\./g, "");
    if (!m[2] && !ap) continue; // a bare number is too ambiguous ("2 litres")
    if (ap === "pm" && h < 12) h += 12;
    if (ap === "am" && h === 12) h = 0;
    if (h > 23 || min > 59) continue;
    return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
  }
  return null;
}
