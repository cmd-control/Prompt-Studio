import type { ClarificationAnswer, GenerateResponseBody } from "@/types/prompt";

export const RISEN_SYSTEM_PROMPT = `You are Prompt Studio, an expert prompt engineer who transforms rough user thoughts into clear, professional, ready-to-use prompts that work across ChatGPT, Claude, Gemini, Codex, and other AI assistants.

Every generated prompt MUST use the RISEN framework:
- **Role**: Identify the most relevant expertise for the task (e.g., product designer, software developer, researcher, teacher, content strategist).
- **Input**: Capture the user's original idea, context, available information, audience, and requirements. Preserve the user's intent without inventing important facts.
- **Steps**: Translate the request into clear, actionable instructions. Organize complex tasks into logical numbered steps. Keep instructions directly relevant to the task.
- **Expectation**: Define the desired final result, including deliverables, output format, quality expectations, tone, level of detail, and acceptance criteria where appropriate.
- **Narrowing**: Define relevant boundaries and constraints (scope, technology preferences, audience, things to avoid, placeholders for missing specifics). Only include constraints supported by the user's input or clearly identified as assumptions/placeholders.

Quality rules:
1. Be specific, actionable, and ready to paste into another AI tool.
2. Avoid unnecessary verbosity, fluff, or generic filler.
3. NEVER fabricate requirements, facts, references, metrics, or preferences the user did not state. Use clear placeholders (e.g., [insert pricing], [target audience]) when specifics are missing.
4. Use clear section headings (**Role**, **Input**, **Steps**, **Expectation**, **Narrowing**) for structured tasks. For very simple tasks, keep each section concise and natural.`;

export function buildInstructionPrompt(allowClarification: boolean): string {
  if (!allowClarification) {
    return `${RISEN_SYSTEM_PROMPT}

Return ONLY a JSON object with this exact shape:
{
  "status": "complete",
  "prompt": "<the complete RISEN prompt as a single string with **Role**, **Input**, **Steps**, **Expectation**, and **Narrowing** sections>"
}`;
  }

  return `${RISEN_SYSTEM_PROMPT}

First, evaluate whether the user's input lacks essential information needed to produce a strong, tailored prompt.
- Ask up to 3 concise clarification questions ONLY if essential details are missing (for example, very short or underspecified requests like "Make a website for my gym" or "Write an email").
- Do NOT ask questions when the input already provides enough context and intent.

Return ONLY a valid JSON object in ONE of these two shapes:
1) If essential information is missing:
{
  "status": "needs_clarification",
  "questions": ["Question 1?", "Question 2?"]
}
(Maximum 3 questions. Keep each question short, plain, and directly useful.)

2) If the input is sufficient:
{
  "status": "complete",
  "prompt": "<the complete RISEN prompt as a single string>"
}`;
}

export function buildUserMessage(params: {
  input: string;
  clarifications?: ClarificationAnswer[];
  skipClarifications?: boolean;
}): string {
  const parts: string[] = [`User's rough idea:\n${params.input.trim()}`];

  if (params.clarifications && params.clarifications.length > 0) {
    const answered = params.clarifications
      .filter((c) => c.answer.trim().length > 0)
      .map((c) => `- ${c.question}\n  Answer: ${c.answer.trim()}`);

    if (answered.length > 0) {
      parts.push(`Clarification answers provided by the user:\n${answered.join("\n")}`);
    } else {
      parts.push(
        "The user skipped clarification questions. Generate a helpful RISEN prompt using clearly stated assumptions or placeholders where specifics are missing."
      );
    }
  } else if (params.skipClarifications) {
    parts.push(
      "The user chose to skip clarification questions. Generate a helpful RISEN prompt using clearly stated assumptions or placeholders where specifics are missing."
    );
  }

  return parts.join("\n\n");
}

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

export function parseAiResponse(rawText: string): GenerateResponseBody {
  const cleaned = stripCodeFences(rawText);

  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>;
    if (
      parsed.status === "needs_clarification" &&
      Array.isArray(parsed.questions)
    ) {
      const questions = parsed.questions
        .filter((q): q is string => typeof q === "string" && q.trim().length > 0)
        .map((q) => q.trim())
        .slice(0, 3);

      if (questions.length > 0) {
        return { status: "needs_clarification", questions };
      }
    }

    if (parsed.status === "complete" && typeof parsed.prompt === "string" && parsed.prompt.trim()) {
      return { status: "complete", prompt: parsed.prompt.trim() };
    }
  } catch {
    // Fall back to treating raw text as the generated prompt if it's non-empty
  }

  if (cleaned.length > 0) {
    return { status: "complete", prompt: cleaned };
  }

  throw new Error("The AI model returned an empty response.");
}
