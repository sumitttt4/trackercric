"use client";
import { Chat, useChat } from "@ai-sdk/react";
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from "ai";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { executeCoachTool } from "@/lib/coach/execute";
import { offlineReply, type CoachPart } from "@/lib/coach/offline";
import { today, uid } from "@/lib/dates";
import { usePlan } from "@/lib/billing";
import { authHeaders } from "@/lib/supabase";
import { api } from "@/lib/api";

export interface CoachMessage { id: string; role: "user" | "assistant"; parts: Array<CoachPart | UIMessage["parts"][number]> }

interface CoachCtx {
  messages: CoachMessage[];
  send: (text: string) => void;
  busy: boolean;
  online: boolean | null; // null while checking
  /** The model is configured but the plan doesn't include it. */
  locked: boolean;
  error: string | null;
  reset: () => void;
}

const Ctx = createContext<CoachCtx | null>(null);

function makeChat() {
  const chat: Chat<UIMessage> = new Chat<UIMessage>({
    transport: new DefaultChatTransport({ api: api("/api/chat"), body: () => ({ today: today() }), headers: () => authHeaders() }),
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
    onToolCall({ toolCall }) {
      if (toolCall.dynamic) return;
      try {
        const output = executeCoachTool(toolCall.toolName, (toolCall.input ?? {}) as Record<string, unknown>);
        void chat.addToolOutput({ tool: toolCall.toolName, toolCallId: toolCall.toolCallId, output });
      } catch (e) {
        void chat.addToolOutput({ tool: toolCall.toolName, toolCallId: toolCall.toolCallId, state: "output-error", errorText: e instanceof Error ? e.message : "Tool failed" });
      }
    },
  });
  return chat;
}

export function CoachProvider({ children }: { children: React.ReactNode }) {
  const chatRef = useRef<Chat<UIMessage> | null>(null);
  chatRef.current ??= makeChat();
  const live = useChat({ chat: chatRef.current });
  const [configured, setConfigured] = useState<boolean | null>(null);
  const plan = usePlan();
  const online = configured === null ? null : configured && plan.pro;
  const [local, setLocal] = useState<CoachMessage[]>([]);
  const [thinking, setThinking] = useState(false);

  useEffect(() => {
    fetch(api("/api/chat")).then((r) => r.json()).then((j) => setConfigured(Boolean(j.online))).catch(() => setConfigured(false));
  }, []);

  const send = useCallback((text: string) => {
    const t = text.trim();
    if (!t) return;
    if (online) {
      void live.sendMessage({ text: t });
      return;
    }
    setLocal((m) => [...m, { id: uid(), role: "user", parts: [{ type: "text", text: t }] }]);
    setThinking(true);
    setTimeout(() => {
      setLocal((m) => [...m, { id: uid(), role: "assistant", parts: offlineReply(t) }]);
      setThinking(false);
    }, 420);
  }, [online, live]);

  const value = useMemo<CoachCtx>(() => ({
    messages: online ? (live.messages as CoachMessage[]) : local,
    send,
    busy: online ? live.status === "submitted" || live.status === "streaming" : thinking,
    online,
    locked: Boolean(configured) && !plan.pro,
    error: online && live.error ? (live.error.message.includes("trial") ? live.error.message : "Coach couldn't reply. Try again in a moment.") : null,
    reset: () => (online ? live.setMessages([]) : setLocal([])),
  }), [online, configured, plan.pro, live.messages, live.status, live.error, local, send, thinking, live]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCoach() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCoach outside CoachProvider");
  return c;
}
