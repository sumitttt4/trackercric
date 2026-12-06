import { anthropic } from "@ai-sdk/anthropic";
import {
  convertToModelMessages, createUIMessageStreamResponse, streamText, toUIMessageStream, type UIMessage,
} from "ai";
import { COACH_INSTRUCTIONS, coachTools } from "@/lib/coach/tools";

export const maxDuration = 60;

const MODEL = "claude-opus-5-5";
const online = () => Boolean(process.env.ANTHROPIC_API_KEY);

/** Lets the client choose between the hosted model and the on-device coach. */
export async function GET() {
  return Response.json({ online: online(), model: online() ? MODEL : null });
}

export async function POST(req: Request) {
  if (!online()) {
    return Response.json({ error: "Coach AI is not configured. Set ANTHROPIC_API_KEY to enable it." }, { status: 503 });
  }
  const { messages, today }: { messages: UIMessage[]; today?: string } = await req.json();
  const todayISO = /^\d{4}-\d{2}-\d{2}$/.test(today ?? "") ? today! : new Date().toISOString().slice(0, 10);

  const result = streamText({
    model: anthropic(MODEL),
    instructions: COACH_INSTRUCTIONS(todayISO),
    messages: await convertToModelMessages(messages),
    tools: coachTools,
    providerOptions: { anthropic: { effort: "medium" } },
  });

  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
}
