"use client";
import { Mascot } from "@/components/mascot";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Mic, Square } from "@/components/ui/icons";
import { useEffect, useRef, useState } from "react";
import { SPRING, cn } from "@/lib/cn";
import { useCoach, type CoachMessage } from "./coach-provider";
import { ToolCard } from "./tool-cards";

const SUGGESTIONS = [
  "How's my readiness today?",
  "Did 75 min football, felt like an 8, left hamstring tightened up near the end",
  "What should I eat before nets at 5?",
  "Rolled my ankle at practice. What now?",
  "Set a 7am mobility alarm on weekdays",
  "Prepare a brief for my physio",
];

/* Minimal Web Speech API typing (not in lib.dom). */
interface SpeechRec {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null;
  start: () => void; stop: () => void;
}
type SpeechCtor = new () => SpeechRec;

function useSpeech(onText: (t: string, final: boolean) => void) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);
  const rec = useRef<SpeechRec | null>(null);
  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    setSupported(Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition));
  }, []);
  const start = () => {
    const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = navigator.language || "en-GB";
    r.interimResults = true;
    r.continuous = false;
    r.onresult = (e) => {
      let text = ""; let final = false;
      for (let i = 0; i < e.results.length; i++) { text += e.results[i][0].transcript; final ||= e.results[i].isFinal; }
      onText(text, final);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    rec.current = r;
    r.start();
    setListening(true);
  };
  const stop = () => { rec.current?.stop(); setListening(false); };
  return { listening, supported, start, stop };
}

export function CoachChat({ compact }: { compact?: boolean }) {
  const { messages, send, busy, online, locked, error } = useCoach();
  const [input, setInput] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const speech = useSpeech((t, final) => { setInput(t); if (final) setTimeout(() => field.current?.focus(), 0); });

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy]);

  const submit = (text = input) => {
    if (!text.trim() || busy) return;
    send(text);
    setInput("");
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={scroller} className={cn("min-h-0 flex-1 overflow-y-auto", compact ? "-mx-1 px-1" : "")} aria-live="polite">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col justify-end pb-4">
            <Mascot pose="wave" size={compact ? 84 : 112} className="-ml-2 mb-2" title="Kip, your coach" />
            <p className="display text-[26px] leading-snug text-ink">Tell me what you did, or ask how you&apos;re tracking.</p>
            <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-ink-2">
              I read your check-ins, sessions, habits and pain log before answering, and I can log entries for you. I won&apos;t diagnose injuries; I&apos;ll tell you when it&apos;s time to see a physio.
            </p>
            <div className="mt-5 flex flex-col items-start gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => submit(s)} className="rounded-[14px] border border-line bg-card px-3.5 py-2.5 text-left text-[13px] leading-snug text-ink hover:border-line-strong">
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-5 py-2">
            {messages.map((m) => <Message key={m.id} m={m} />)}
            {busy && (
              <div className="flex items-center gap-2 text-[13px] text-ink-2">
                <span className="ai-pulse grid size-2 place-items-center"><span className="relative size-2 rounded-full bg-accent" /></span>
                Reading your log
              </div>
            )}
          </div>
        )}
      </div>

      {error && <p className="mb-2 rounded-[10px] bg-stop-soft px-3 py-2 text-[13px] text-stop">{error}</p>}

      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="mt-3 rounded-[18px] border border-line bg-card p-2 focus-within:border-ink">
        <textarea
          ref={field}
          value={input}
          rows={compact ? 2 : 2}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
          placeholder={speech.listening ? "Listening…" : "Did 60 min nets, RPE 7…"}
          aria-label="Message Coach"
          className="block w-full resize-none bg-transparent px-2 py-1.5 text-[15px] outline-none placeholder:text-ink-3"
        />
        <div className="flex items-center justify-between">
          <span className="px-2 text-[11px] text-ink-3">
            {online === null ? "" : online ? "Coach AI, with your history" : locked
              ? <Link href="/pricing" className="underline-offset-2 hover:text-ink hover:underline">Quick-log mode. Upgrade for Coach AI</Link>
              : "Quick-log mode. Add a Gemini or Grok key for Coach AI"}
          </span>
          <div className="flex items-center gap-1.5">
            {speech.supported && (
              <motion.button type="button" whileTap={{ scale: 0.9 }} transition={SPRING}
                onClick={() => (speech.listening ? speech.stop() : speech.start())}
                aria-label={speech.listening ? "Stop dictation" : "Dictate"}
                className={cn("relative grid size-9 place-items-center rounded-full transition-colors", speech.listening ? "bg-accent text-white" : "text-ink-2 hover:bg-ink/5 hover:text-ink")}>
                {speech.listening && <span className="absolute inset-0 animate-ping rounded-full bg-accent/40" />}
                {speech.listening ? <Square className="relative size-3.5 fill-current" /> : <Mic className="size-[18px]" />}
              </motion.button>
            )}
            <button type="submit" disabled={!input.trim() || busy} aria-label="Send"
              className="grid size-9 place-items-center rounded-full bg-accent text-white transition-opacity disabled:opacity-30">
              <ArrowUp className="size-[18px]" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

function Message({ m }: { m: CoachMessage }) {
  if (m.role === "user") {
    const text = m.parts.map((p) => (p.type === "text" ? (p as { text: string }).text : "")).join("");
    return (
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={SPRING} className="flex justify-end">
        <div className="max-w-[85%] rounded-[18px] rounded-br-[6px] bg-ink px-4 py-2.5 text-[15px] leading-relaxed text-on-ink">{text}</div>
      </motion.div>
    );
  }
  return (
    <div className="space-y-2.5">
      <AnimatePresence initial={false}>
        {m.parts.map((p, i) => {
          if (p.type === "text") {
            const text = (p as { text: string }).text;
            return text.trim() ? (
              <motion.div key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-[62ch] whitespace-pre-wrap text-[15px] leading-relaxed text-ink">
                {text}
              </motion.div>
            ) : null;
          }
          if (typeof p.type === "string" && p.type.startsWith("tool-")) {
            const tp = p as unknown as { type: string; state: string; input?: Record<string, unknown>; output?: unknown; errorText?: string; toolCallId: string };
            return <ToolCard key={tp.toolCallId ?? i} name={tp.type.slice(5)} state={tp.state} input={tp.input} output={tp.output} errorText={tp.errorText} />;
          }
          return null;
        })}
      </AnimatePresence>
    </div>
  );
}
