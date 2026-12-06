import { anthropic } from "@ai-sdk/anthropic";
import { generateText } from "ai";

export const maxDuration = 30;

/** Rewrites the computed morning brief in the coach's voice. The client falls back to the computed text. */
export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return Response.json({ brief: null });
  const { snapshot, draft } = await req.json();
  try {
    const { text } = await generateText({
      model: anthropic("claude-opus-5-5"),
      instructions:
        "You write a two-sentence morning brief for an athlete. Use only the numbers provided. Mention yesterday's load or rest, the 3-day sleep trend, and any active pain. Never diagnose or mention medication. Plain prose, no greeting, no headings, under 60 words.",
      prompt: `Snapshot:\n${JSON.stringify(snapshot)}\n\nComputed draft:\n${draft}`,
      providerOptions: { anthropic: { effort: "low" } },
    });
    return Response.json({ brief: text.trim() });
  } catch {
    return Response.json({ brief: null }, { status: 502 });
  }
}
