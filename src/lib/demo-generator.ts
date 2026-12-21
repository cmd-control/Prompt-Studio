import type { ClarificationAnswer, GenerateResponseBody } from "@/types/prompt";

function detectClarificationQuestions(input: string): string[] {
  const normalized = input.trim().toLowerCase();
  const wordCount = normalized.split(/\s+/).filter(Boolean).length;

  // If the user already wrote a detailed request, don't ask questions
  if (wordCount >= 22) {
    return [];
  }

  if (/\b(website|web app|landing page|site|portfolio)\b/.test(normalized)) {
    return [
      "Who is the primary audience for this website?",
      "What key sections or features should it include?",
      "Do you have a preferred visual style or tone?",
    ];
  }

  if (/\b(email|newsletter|message|outreach|reply)\b/.test(normalized)) {
    return [
      "Who is the recipient and what is your relationship to them?",
      "What is the main goal or action you want them to take?",
      "What tone should the message have (e.g., formal, friendly, direct)?",
    ];
  }

  if (/\b(code|script|api|function|app|bug|refactor|program)\b/.test(normalized)) {
    return [
      "Which programming language, framework, or runtime should be used?",
      "What are the main inputs, outputs, or constraints?",
      "Do you need tests, error handling, or documentation included?",
    ];
  }

  if (wordCount < 14) {
    return [
      "Who is the intended audience or end user?",
      "What format or deliverable do you want as the final output?",
      "Are there any specific constraints, preferences, or things to avoid?",
    ];
  }

  return [];
}

function inferRole(input: string): string {
  const lower = input.toLowerCase();
  if (/\b(gym|fitness)\b/.test(lower) && /\b(website|site|page)\b/.test(lower)) {
    return "Act as an experienced web designer and developer specializing in fitness websites.";
  }
  if (/\b(website|landing page|ui|ux|design|figma)\b/.test(lower)) {
    return "Act as a senior product designer and front-end web developer.";
  }
  if (/\b(code|api|typescript|python|react|next|bug|database|sql)\b/.test(lower)) {
    return "Act as a senior software engineer focused on clean, maintainable architecture.";
  }
  if (/\b(email|blog|article|copy|post|newsletter|write|story)\b/.test(lower)) {
    return "Act as an experienced content strategist and clear, persuasive writer.";
  }
  if (/\b(research|analyze|analysis|summary|report|study)\b/.test(lower)) {
    return "Act as a thorough research analyst who synthesizes complex information clearly.";
  }
  if (/\b(plan|roadmap|strategy|launch|marketing|business)\b/.test(lower)) {
    return "Act as a strategic product and operations advisor.";
  }
  return "Act as a knowledgeable specialist suited to completing this task effectively.";
}

export function generateDemoResponse(params: {
  input: string;
  clarifications?: ClarificationAnswer[];
  skipClarifications?: boolean;
  forceGenerate?: boolean;
}): GenerateResponseBody {
  const trimmed = params.input.trim();
  const hasClarifications = Boolean(params.clarifications && params.clarifications.length > 0);

  if (!params.skipClarifications && !params.forceGenerate && !hasClarifications) {
    const questions = detectClarificationQuestions(trimmed);
    if (questions.length > 0) {
      return {
        status: "needs_clarification",
        questions,
        isDemo: true,
      };
    }
  }

  const role = inferRole(trimmed);
  const answered = (params.clarifications ?? []).filter((c) => c.answer.trim().length > 0);

  const inputLines = [trimmed];
  if (answered.length > 0) {
    inputLines.push(
      "",
      "Additional context:",
      ...answered.map((item) => `- ${item.question} ${item.answer.trim()}`)
    );
  }

  const isWebsite = /\b(website|site|landing page)\b/i.test(trimmed);
  const steps = isWebsite
    ? [
        "1. Define a clear structure and information hierarchy tailored to the target audience.",
        "2. Design a responsive layout that works seamlessly on desktop, tablet, and mobile devices.",
        "3. Include the core sections and features needed to communicate value and guide visitors.",
        "4. Keep navigation intuitive and copy concise and scannable.",
        "5. Provide clean, well-organized implementation or wireframe details.",
      ]
    : [
        "1. Clarify the core objective and structure the response logically.",
        "2. Address each part of the request directly using concrete, actionable details.",
        "3. Organize the output with clear headings or steps so it is easy to apply.",
        "4. Review the result to ensure it stays faithful to the original intent.",
      ];

  const expectation = isWebsite
    ? "Deliver a polished, responsive website plan or implementation with clear navigation, readable content, and a cohesive visual hierarchy."
    : "Deliver a clear, well-structured, ready-to-use result that directly fulfills the request with practical detail and an appropriate tone.";

  const narrowing =
    answered.length > 0
      ? "Follow the context and preferences provided above. Use clear placeholders (such as [insert details]) for any specifics not yet supplied, and avoid inventing unstated facts."
      : "Keep the scope focused on the stated goal. Use clear placeholders for any missing specifics (such as names, dates, pricing, or contact details) rather than inventing facts.";

  const prompt = [
    "**Role**",
    role,
    "",
    "**Input**",
    inputLines.join("\n"),
    "",
    "**Steps**",
    steps.join("\n"),
    "",
    "**Expectation**",
    expectation,
    "",
    "**Narrowing**",
    narrowing,
  ].join("\n");

  return {
    status: "complete",
    prompt,
    isDemo: true,
  };
}
