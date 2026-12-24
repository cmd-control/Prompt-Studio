import { NextResponse } from "next/server";
import { getMissingSupabaseEnvVars, isSupabaseConfigured } from "@/lib/supabase/env";
import type { ApiConfigStatus } from "@/types/prompt";

export function resolveGeminiModel(rawModel?: string): string {
  const trimmed = (rawModel ?? "").trim();
  if (!trimmed) return "gemini-3.5-flash-lite";
  if (trimmed.toLowerCase() === "gemini pro") return "gemini-3.5-flash-lite";
  return trimmed;
}

export async function GET() {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  const model = resolveGeminiModel(process.env.GEMINI_MODEL);
  const supabaseConfigured = isSupabaseConfigured();

  const payload: ApiConfigStatus = {
    configured: apiKey.length > 0 && apiKey !== "your_gemini_api_key_here",
    model,
    provider: "Google Gemini",
    supabaseConfigured,
    missingSupabaseEnv: supabaseConfigured ? [] : getMissingSupabaseEnvVars(),
  };

  return NextResponse.json(payload);
}
