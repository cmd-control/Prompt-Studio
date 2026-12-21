import { NextResponse } from "next/server";
import { generateDemoResponse } from "@/lib/demo-generator";
import {
  buildInstructionPrompt,
  buildUserMessage,
  parseAiResponse,
} from "@/lib/risen";
import type { GenerateRequestBody } from "@/types/prompt";

const MAX_INPUT_LENGTH = 20000;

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
      { error: `Input is too long (maximum ${MAX_INPUT_LENGTH.toLocaleString()} characters).` },
      { status: 400 }
    );
  }

  if (body.demoMode) {
    const demoResult = generateDemoResponse({
      input,
      clarifications: body.clarifications,
      skipClarifications: body.skipClarifications,
      forceGenerate: body.forceGenerate,
    });
    return NextResponse.json(demoResult);
  }

  const apiKey = (process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "").trim();
  if (!apiKey || apiKey === "your_api_key_here") {
    return NextResponse.json(
      {
        error:
          "No AI API key is configured on the server. Add AI_API_KEY to .env.local or enable Demonstration Mode in Settings.",
        code: "API_KEY_MISSING",
      },
      { status: 503 }
    );
  }

  const model = process.env.AI_MODEL || process.env.OPENAI_MODEL || "gpt-4o-mini";
  const baseUrl = (
    process.env.AI_BASE_URL ||
    process.env.OPENAI_BASE_URL ||
    "https://api.openai.com/v1"
  ).replace(/\/+$/, "");

  const hasClarifications = Boolean(body.clarifications && body.clarifications.length > 0);
  const allowClarification =
    !body.skipClarifications && !body.forceGenerate && !hasClarifications;

  const systemPrompt = buildInstructionPrompt(allowClarification);
  const userMessage = buildUserMessage({
    input,
    clarifications: body.clarifications,
    skipClarifications: body.skipClarifications,
  });

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      let detail = `AI provider returned status ${response.status}.`;
      try {
        const errJson = (await response.json()) as { error?: { message?: string } };
        if (errJson?.error?.message) {
          detail = errJson.error.message;
        }
      } catch {
        // Ignore parse failure on error body
      }
      return NextResponse.json(
        { error: detail, code: "PROVIDER_ERROR" },
        { status: 502 }
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = data?.choices?.[0]?.message?.content ?? "";

    const parsed = parseAiResponse(rawContent);
    return NextResponse.json(parsed);
  } catch (error) {
    const isTimeout =
      error instanceof Error &&
      (error.name === "TimeoutError" || error.name === "AbortError");

    return NextResponse.json(
      {
        error: isTimeout
          ? "The request timed out while waiting for the AI model. Please try again."
          : "Unable to reach the AI provider. Check your network connection and API configuration.",
        code: isTimeout ? "TIMEOUT" : "NETWORK_ERROR",
      },
      { status: 502 }
    );
  }
}
