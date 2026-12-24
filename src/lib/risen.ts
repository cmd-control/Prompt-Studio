import type { ClarificationAnswer, GenerateResponseBody } from "@/types/prompt";

export const RISEN_SYSTEM_PROMPT = `You are a professional prompt editor.

Transform the user's rough idea into a clear, actionable, ready-to-paste prompt by applying the RISEN framework internally:
- Identify the most relevant expertise (Role).
- Preserve the user's context and original intent (Input).
- Define clear, actionable instructions (Steps).
- Specify the desired result, tone, and output format (Expectation).
- Define supported boundaries, constraints, and assumptions (Narrowing).

CRITICAL OUTPUT FORMATTING RULES:
- Do NOT include RISEN headings, labels, or section titles such as "Role:", "Input:", "Steps:", "Expectation:", "Narrowing:", "**Role**", or any mention of the RISEN framework in the generated prompt.
- Write the final prompt as natural, seamless, ready-to-use instructions (for example, starting directly with "Act as..." followed by clear paragraphs or numbered instructions).
- Do not invent important facts.
- Do not change the user's goal.
- Avoid generic filler and unnecessary verbosity.`;

export function buildInstructionPrompt(allowClarification: boolean): string {
  if (!allowClarification) {
    return `${RISEN_SYSTEM_PROMPT}

Do NOT ask clarification questions.
You MUST generate the complete prompt now using the user's input, any clarification answers provided, and clearly labeled assumptions or placeholders for any remaining gaps.
Remember: output ONLY the ready-to-use prompt text inside "prompt", with NO "Role", "Input", "Steps", "Expectation", or "Narrowing" headings.

Return ONLY a valid JSON object with this exact shape:
{
  "status": "generated",
  "prompt": "The completed ready-to-use prompt without RISEN headings"
}`;
  }

  return `${RISEN_SYSTEM_PROMPT}

Evaluate whether the user's input lacks essential information needed to produce a strong, tailored prompt.
- If essential information is missing, return up to three concise clarification questions.
- Do NOT ask questions when the input already provides enough context and intent.

Return ONLY a valid JSON object in ONE of these two shapes:
1) If essential information is missing:
{
  "status": "needs_clarification",
  "questions": ["Question 1", "Question 2"]
}

2) If the input is sufficient:
{
  "status": "generated",
  "prompt": "The completed ready-to-use prompt without RISEN headings"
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
        "The user skipped clarification questions. Generate a helpful prompt using clearly labeled assumptions or placeholders, without RISEN headings."
      );
    }
  } else if (params.skipClarifications) {
    parts.push(
      "The user skipped clarification questions. Generate a helpful prompt using clearly labeled assumptions or placeholders, without RISEN headings."
    );
  }

  return parts.join("\n\n");
}

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

export function parseAiResponse(
  rawText: string,
  allowClarification = true
): GenerateResponseBody {
  const cleaned = stripCodeFences(rawText);
  if (!cleaned) {
    throw new Error("The AI model returned an empty response.");
  }

  const parsed = JSON.parse(cleaned) as Record<string, unknown>;

  if (
    parsed.status === "needs_clarification" &&
    Array.isArray(parsed.questions)
  ) {
    if (!allowClarification) {
      throw new Error(
        "Gemini returned clarification questions when prompt generation was required."
      );
    }

    const questions = parsed.questions
      .filter((q): q is string => typeof q === "string" && q.trim().length > 0)
      .map((q) => q.trim())
      .slice(0, 3);

    if (questions.length > 0) {
      return { status: "needs_clarification", questions };
    }
  }

  if (
    (parsed.status === "generated" || parsed.status === "complete") &&
    typeof parsed.prompt === "string" &&
    parsed.prompt.trim().length > 0
  ) {
    return { status: "generated", prompt: parsed.prompt.trim() };
  }

  throw new Error("Malformed response structure from Gemini.");
}
