import {
  convertToModelMessages, createUIMessageStreamResponse, streamText, toUIMessageStream, type UIMessage,
} from "ai";
import { COACH_INSTRUCTIONS, coachTools } from "@/lib/coach/tools";
import { coachModel } from "@/lib/server/ai";
import { requirePro } from "@/lib/server/billing";

export const maxDuration = 60;

/** Lets the client choose between the hosted model and the on-device coach. */
export async function GET() {
  const m = coachModel();
  return Response.json({ online: Boolean(m), provider: m?.provider ?? null, model: m?.id ?? null });
}

export async function POST(req: Request) {
  const m = coachModel();
  if (!m) {
    return Response.json({ error: "Coach AI is not configured. Set GOOGLE_GENERATIVE_AI_API_KEY or XAI_API_KEY." }, { status: 503 });
  }
  const access = await requirePro(req);
  if (!access.ok) return Response.json({ error: access.error }, { status: access.status });

  const { messages, today }: { messages: UIMessage[]; today?: string } = await req.json();
  const todayISO = /^\d{4}-\d{2}-\d{2}$/.test(today ?? "") ? today! : new Date().toISOString().slice(0, 10);

  const result = streamText({
    model: m.model,
    instructions: COACH_INSTRUCTIONS(todayISO),
    messages: await convertToModelMessages(messages.slice(-30)),
    tools: coachTools,
  });

  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
}
