import "server-only";
import { google } from "@ai-sdk/google";
import { xai } from "@ai-sdk/xai";
import type { LanguageModel } from "ai";

export interface CoachModel { model: LanguageModel; provider: "gemini" | "grok"; id: string }

/**
 * Picks the chat model from the keys that are set.
 * AI_PROVIDER=grok prefers Grok when both keys exist; Gemini is the default because its free tier covers this app.
 */
export function coachModel(): CoachModel | null {
  const hasGemini = Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
  const hasGrok = Boolean(process.env.XAI_API_KEY);
  const preferGrok = process.env.AI_PROVIDER === "grok";
  if (hasGrok && (preferGrok || !hasGemini)) {
    const id = process.env.XAI_MODEL || "grok-4-1-fast-non-reasoning";
    return { model: xai(id), provider: "grok", id };
  }
  if (hasGemini) {
    const id = process.env.GEMINI_MODEL || "gemini-2.5-flash";
    return { model: google(id), provider: "gemini", id };
  }
  return null;
}
