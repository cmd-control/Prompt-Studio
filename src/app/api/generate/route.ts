import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { resolveGeminiModel } from "@/app/api/config/route";
import { generateDemoResponse } from "@/lib/demo-generator";
import {
  buildInstructionPrompt,
  buildUserMessage,
  parseAiResponse,
} from "@/lib/risen";
import type { GenerateRequestBody } from "@/types/prompt";

const MAX_INPUT_LENGTH = 20000;

function sanitizeErrorForLog(err: unknown, apiKey: string): string {
  const raw =
    err instanceof Error
      ? `${err.name}: ${err.message}`
      : typeof err === "string"
      ? err
      : JSON.stringify(err);
  if (!apiKey) return raw;
  return raw.split(apiKey).join("[REDACTED]");
}

function classifyGeminiError(err: unknown): string {
  const message =
    err instanceof Error ? err.message : typeof err === "string" ? err : "";
  const lower = message.toLowerCase();

  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("unauthorized") ||
    lower.includes("401") ||
    lower.includes("403")
  ) {
    return "Invalid Gemini API key.";
  }

  if (
    lower.includes("429") ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("resource_exhausted")
  ) {
    return "Gemini free-tier rate limit or quota exceeded.";
  }

  if (
    lower.includes("404") ||
    lower.includes("not_found") ||
    lower.includes("no longer available")
  ) {
    return "Configured Gemini model is unavailable.";
  }

  if (lower.includes("malformed") || lower.includes("json") || lower.includes("empty response")) {
    return "Gemini returned a malformed response.";
  }

  return "Gemini service is temporarily unavailable.";
}

export async function POST(request: Request) {
  let body: GenerateRequestBody;

  try {
    body = (await request.json()) as GenerateRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const input = typeof body.input === "string" ? body.input.trim() : "";
  if (!input) {
    return NextResponse.json(
      { error: "Please enter your idea before generating a prompt." },
      { status: 400 }
    );
  }

  if (input.length > MAX_INPUT_LENGTH) {
    return NextResponse.json(
      {
        error: `Input is too long (maximum ${MAX_INPUT_LENGTH.toLocaleString()} characters).`,
      },
      { status: 400 }
    );
  }

  const buildFallback = (reason?: string) => {
    const fallback = generateDemoResponse({
      input,
      clarifications: body.clarifications,
      skipClarifications: body.skipClarifications,
      forceGenerate: body.forceGenerate,
    });
    if (reason) {
      return {
        ...fallback,
        isDemo: false,
        fallbackUsed: true,
        fallbackReason: reason,
      };
    }
    return fallback;
  };

  if (body.demoMode) {
    return NextResponse.json(buildFallback());
  }

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json(
      buildFallback("Gemini API key is not configured.")
    );
  }

  const model = resolveGeminiModel(process.env.GEMINI_MODEL);
  const hasClarifications = Boolean(
    body.clarifications && body.clarifications.length > 0
  );
  const allowClarification =
    !body.skipClarifications && !body.forceGenerate && !hasClarifications;

  const systemInstruction = buildInstructionPrompt(allowClarification);
  const userMessage = buildUserMessage({
    input,
    clarifications: body.clarifications,
    skipClarifications: body.skipClarifications,
  });

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: userMessage,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.4,
      },
    });

    const parsed = parseAiResponse(response.text ?? "", allowClarification);
    return NextResponse.json(parsed);
  } catch (err) {
    console.error(
      "[Prompt Studio] Gemini generation failed:",
      sanitizeErrorForLog(err, apiKey)
    );
    const reason = classifyGeminiError(err);
    return NextResponse.json(buildFallback(reason));
  }
}
