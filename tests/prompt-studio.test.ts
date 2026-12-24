import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateDemoResponse } from "../src/lib/demo-generator.ts";
import {
  buildInstructionPrompt,
  buildUserMessage,
  parseAiResponse,
} from "../src/lib/risen.ts";
import {
  createSavedPromptRecord,
  deleteSavedPrompt,
  derivePromptTitle,
  filterSavedPrompts,
  loadHistory,
  renameSavedPrompt,
  saveHistory,
  toggleFavoritePrompt,
  upsertSavedPrompt,
} from "../src/lib/storage.ts";

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  clear(): void {
    this.map.clear();
  }
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe("RISEN prompt generation", () => {
  it("builds instruction prompt with RISEN guidance and forbids RISEN headings", () => {
    const prompt = buildInstructionPrompt(true);
    assert.match(prompt, /Role/);
    assert.match(prompt, /Input/);
    assert.match(prompt, /Steps/);
    assert.match(prompt, /Expectation/);
    assert.match(prompt, /Narrowing/);
    assert.match(prompt, /Do NOT include RISEN headings/i);
  });

  it("includes clarification answers in user message", () => {
    const msg = buildUserMessage({
      input: "Create a website for my gym.",
      clarifications: [
        { question: "Who is it for?", answer: "Local beginners" },
      ],
    });
    assert.match(msg, /Create a website for my gym\./);
    assert.match(msg, /Local beginners/);
  });

  it("parses valid JSON clarification and complete responses", () => {
    const clarif = parseAiResponse(
      '```json\n{"status":"needs_clarification","questions":["Q1?","Q2?"]}\n```'
    );
    assert.equal(clarif.status, "needs_clarification");
    if (clarif.status === "needs_clarification") {
      assert.deepEqual(clarif.questions, ["Q1?", "Q2?"]);
    }

    const generated = parseAiResponse(
      '{"status":"generated","prompt":"Act as a senior product designer..."}'
    );
    assert.equal(generated.status, "generated");
    if (generated.status === "generated") {
      assert.match(generated.prompt, /Act as a senior product designer/);
    }
  });

  it("demo generator asks up to 3 clarification questions for vague inputs and generates RISEN when skipped", () => {
    const vague = generateDemoResponse({ input: "Create a website for my gym." });
    assert.equal(vague.status, "needs_clarification");
    if (vague.status === "needs_clarification") {
      assert.ok(vague.questions.length > 0 && vague.questions.length <= 3);
    }

    const skipped = generateDemoResponse({
      input: "Create a website for my gym.",
      skipClarifications: true,
    });
    assert.equal(skipped.status, "generated");
    if (skipped.status === "generated") {
      assert.match(skipped.prompt, /Act as/);
      assert.doesNotMatch(skipped.prompt, /\*\*Role\*\*|\*\*Input\*\*|\*\*Steps\*\*|\*\*Expectation\*\*|\*\*Narrowing\*\*/);
    }
  });

  it("handles the two-step clarification-answer flow and forbids re-clarification when forceGenerate is active", () => {
    // Step 1: vague input triggers clarification questions
    const step1 = generateDemoResponse({ input: "Create a website for my gym." });
    assert.equal(step1.status, "needs_clarification");
    assert.ok(step1.status === "needs_clarification" && step1.questions.length === 3);

    // Step 2: instruction prompt with allowClarification=false forbids further questions
    const instruction = buildInstructionPrompt(false);
    assert.match(instruction, /Do NOT ask clarification questions/i);

    // Parser rejects needs_clarification when allowClarification is false
    assert.throws(
      () =>
        parseAiResponse(
          '{"status":"needs_clarification","questions":["Another question?"]}',
          false
        ),
      /prompt generation was required/
    );

    // Answering clarifications and setting forceGenerate produces a generated RISEN prompt
    const clarifications =
      step1.status === "needs_clarification"
        ? step1.questions.map((question, idx) => ({
            question,
            answer: `Answer ${idx + 1}`,
          }))
        : [];

    const step2 = generateDemoResponse({
      input: "Create a website for my gym.",
      clarifications,
      forceGenerate: true,
    });
    assert.equal(step2.status, "generated");
    if (step2.status === "generated") {
      assert.match(step2.prompt, /Act as/);
      assert.doesNotMatch(step2.prompt, /\*\*Role\*\*|\*\*Input\*\*|\*\*Steps\*\*|\*\*Expectation\*\*|\*\*Narrowing\*\*/);
      assert.match(step2.prompt, /Answer 1/);
      assert.match(step2.prompt, /Answer 2/);
    }
  });
});

describe("Saved prompt history", () => {
  it("creates, persists, searches, favorites, renames, and deletes prompts", () => {
    const storage = new MemoryStorage();
    const record = createSavedPromptRecord({
      originalInput: "Create a website for my gym.",
      generatedPrompt: "**Role**\nAct as a web designer.",
      id: "test-1",
    });

    assert.equal(derivePromptTitle("Create a website for my gym."), "Create a website for my gym.");

    let list = upsertSavedPrompt([], record);
    saveHistory(list, storage);
    const loaded = loadHistory(storage);
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].id, "test-1");

    list = toggleFavoritePrompt(loaded, "test-1");
    assert.equal(list[0].isFavorite, true);
    assert.equal(filterSavedPrompts(list, "", true).length, 1);

    list = renameSavedPrompt(list, "test-1", "Gym Website Prompt");
    assert.equal(list[0].title, "Gym Website Prompt");
    assert.equal(filterSavedPrompts(list, "gym website").length, 1);

    list = deleteSavedPrompt(list, "test-1");
    assert.equal(list.length, 0);
  });
});
