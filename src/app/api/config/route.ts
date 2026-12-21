import { NextResponse } from "next/server";
import type { ApiConfigStatus } from "@/types/prompt";

export async function GET() {
  const apiKey = process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "";
  const model = process.env.AI_MODEL || process.env.OPENAI_MODEL || "gpt-4o-mini";
  const baseUrl =
    process.env.AI_BASE_URL || process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";

  let provider = "OpenAI-compatible";
  try {
    provider = new URL(baseUrl).hostname;
  } catch {
    provider = "OpenAI-compatible";
  }

  const payload: ApiConfigStatus = {
    configured: apiKey.trim().length > 0 && apiKey !== "your_api_key_here",
    model,
    provider,
  };

  return NextResponse.json(payload);
}
