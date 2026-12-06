"use client";
import { Chat, useChat } from "@ai-sdk/react";
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls, type UIMessage } from "ai";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { executeCoachTool } from "@/lib/coach/execute";
import { offlineReply, type CoachPart } from "@/lib/coach/offline";
import { today, uid } from "@/lib/dates";

export interface CoachMessage { id: string; role: "user" | "assistant"; parts: Array<CoachPart | UIMessage["parts"][number]> }

interface CoachCtx {
  messages: CoachMessage[];
  send: (text: string) => void;
  busy: boolean;
  online: boolean | null; // null while checking
  error: string | null;
  reset: () => void;
}

const Ctx = createContext<CoachCtx | null>(null);

function makeChat() {
  const chat: Chat<UIMessage> = new Chat<UIMessage>({
    transport: new DefaultChatTransport({ api: "/api/chat", body: () => ({ today: today() }) }),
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
  const [online, setOnline] = useState<boolean | null>(null);
  const [local, setLocal] = useState<CoachMessage[]>([]);
  const [thinking, setThinking] = useState(false);

  useEffect(() => {
    fetch("/api/chat").then((r) => r.json()).then((j) => setOnline(Boolean(j.online))).catch(() => setOnline(false));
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
    error: online && live.error ? "Coach couldn't reply. Check the API key and try again." : null,
    reset: () => (online ? live.setMessages([]) : setLocal([])),
  }), [online, live.messages, live.status, live.error, local, send, thinking, live]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCoach() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCoach outside CoachProvider");
  return c;
}
