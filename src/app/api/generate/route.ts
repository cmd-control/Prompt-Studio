import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { resolveGeminiModel } from "@/app/api/config/route";
import { generateDemoResponse } from "@/lib/demo-generator";
import { createSupabaseServerClient } from "@/lib/supabase/server";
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

function classifyGeminiError(
  err: unknown,
  model: string
): { status: number; code: string; message: string } {
  const raw =
    err instanceof Error ? err.message : typeof err === "string" ? err : "";
  const lower = raw.toLowerCase();

  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("unauthorized") ||
    lower.includes("401") ||
    lower.includes("403")
  ) {
    return {
      status: 401,
      code: "INVALID_API_KEY",
      message:
        "Gemini generation failed: Invalid API key. Check GEMINI_API_KEY in .env.local.",
    };
  }

  if (
    lower.includes("429") ||
    lower.includes("quota") ||
    lower.includes("rate limit") ||
    lower.includes("resource_exhausted")
  ) {
    return {
      status: 429,
      code: "QUOTA_EXCEEDED",
      message:
        "Gemini generation failed: Rate limit or free-tier quota exceeded. Please wait and try again.",
    };
  }

  if (
    lower.includes("404") ||
    lower.includes("not_found") ||
    lower.includes("no longer available")
  ) {
    return {
      status: 404,
      code: "MODEL_UNAVAILABLE",
      message: `Gemini generation failed: Configured model (${model}) is unavailable.`,
    };
  }

  if (
    lower.includes("malformed") ||
    lower.includes("json") ||
    lower.includes("empty response") ||
    lower.includes("prompt generation was required")
  ) {
    return {
      status: 502,
      code: "MALFORMED_RESPONSE",
      message:
        "Gemini generation failed: Received a malformed response from Gemini. Please try again.",
    };
  }

  if (
    lower.includes("503") ||
    lower.includes("unavailable") ||
    lower.includes("high demand") ||
    lower.includes("overloaded")
  ) {
    return {
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message:
        "Gemini generation failed: Gemini is temporarily experiencing high demand (503). Please try again in a moment.",
    };
  }

  return {
    status: 502,
    code: "GEMINI_ERROR",
    message:
      "Gemini generation failed: Network or server error while contacting Gemini. Please try again.",
  };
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

  // Verify Supabase configuration and authenticated user on the server
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and restart the server.",
        code: "SUPABASE_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      {
        error: "Your session is missing or expired. Please sign in to generate prompts.",
        code: "UNAUTHORIZED",
      },
      { status: 401 }
    );
  }

  // Local rule-based RISEN generator is ONLY used when Demonstration Mode is explicitly active
  if (body.demoMode) {
    console.info("[Prompt Studio] Generation mode: demonstration (local)");
    const demoResult = generateDemoResponse({
      input,
      clarifications: body.clarifications,
      skipClarifications: body.skipClarifications,
      forceGenerate: body.forceGenerate,
    });
    return NextResponse.json(demoResult);
  }

  const model = resolveGeminiModel(process.env.GEMINI_MODEL);
  const hasClarifications = Boolean(
    body.clarifications && body.clarifications.length > 0
  );
  // Always generate the prompt directly without asking clarification questions
  const allowClarification = false;

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    console.error("[Prompt Studio] Gemini request blocked:", {
      geminiAttempted: false,
      model,
      hasClarifications,
      forceGenerate: Boolean(body.forceGenerate),
      errorClassification: "API_KEY_MISSING",
    });
    return NextResponse.json(
      {
        error:
          "Gemini generation failed: API key is missing. Add GEMINI_API_KEY to .env.local and restart the development server.",
        code: "API_KEY_MISSING",
      },
      { status: 503 }
    );
  }

  const systemInstruction = buildInstructionPrompt(allowClarification);
  const userMessage = buildUserMessage({
    input,
    clarifications: body.clarifications,
    skipClarifications: body.skipClarifications,
  });

  console.info("[Prompt Studio] Calling Gemini:", {
    geminiAttempted: true,
    model,
    hasClarifications,
    forceGenerate: Boolean(body.forceGenerate),
    allowClarification,
  });

  try {
    const ai = new GoogleGenAI({ apiKey });
    const callGemini = () =>
      ai.models.generateContent({
        model,
        contents: userMessage,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          temperature: 0.4,
        },
      });

    let response;
    try {
      response = await callGemini();
    } catch (firstErr) {
      const firstClassified = classifyGeminiError(firstErr, model);
      if (firstClassified.code === "SERVICE_UNAVAILABLE") {
        console.warn("[Prompt Studio] Gemini 503 transient error, retrying once…");
        await new Promise((resolve) => setTimeout(resolve, 800));
        response = await callGemini();
      } else {
        throw firstErr;
      }
    }

    const parsed = parseAiResponse(response.text ?? "", allowClarification);
    console.info("[Prompt Studio] Gemini succeeded:", {
      geminiAttempted: true,
      model,
      hasClarifications,
      geminiResponseStatus: "ok",
      parsedStatus: parsed.status,
    });

    return NextResponse.json(parsed);
  } catch (err) {
    const classified = classifyGeminiError(err, model);
    console.error("[Prompt Studio] Gemini failed:", {
      geminiAttempted: true,
      model,
      hasClarifications,
      geminiResponseStatus: "error",
      errorClassification: classified.code,
      detail: sanitizeErrorForLog(err, apiKey),
    });

    return NextResponse.json(
      {
        error: classified.message,
        code: classified.code,
      },
      { status: classified.status }
    );
  }
}
