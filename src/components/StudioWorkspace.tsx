"use client";

import { useRef, useState } from "react";
import type { ApiConfigStatus, ClarificationAnswer } from "@/types/prompt";

interface StudioWorkspaceProps {
  input: string;
  onInputChange: (value: string) => void;
  generatedPrompt: string;
  onGeneratedPromptChange: (value: string) => void;
  clarifications: ClarificationAnswer[];
  onClarificationsChange: (items: ClarificationAnswer[]) => void;
  pendingQuestions: string[];
  isGenerating: boolean;
  error: string | null;
  errorCode: string | null;
  apiConfig: ApiConfigStatus | null;
  demoMode: boolean;
  isSaved: boolean;
  onGenerate: (options?: {
    clarifications?: ClarificationAnswer[];
    skipClarifications?: boolean;
    forceGenerate?: boolean;
  }) => void;
  onClearInput: () => void;
  onSave: () => void;
  onEnableDemoMode: () => void;
  onOpenSettings: () => void;
}

export function StudioWorkspace({
  input,
  onInputChange,
  generatedPrompt,
  onGeneratedPromptChange,
  clarifications,
  onClarificationsChange,
  pendingQuestions,
  isGenerating,
  error,
  errorCode,
  apiConfig,
  demoMode,
  isSaved,
  onGenerate,
  onClearInput,
  onSave,
  onEnableDemoMode,
  onOpenSettings,
}: StudioWorkspaceProps) {
  const [copied, setCopied] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [draftAnswers, setDraftAnswers] = useState<Record<number, string>>({});
  const outputRef = useRef<HTMLTextAreaElement>(null);

  const hasPrompt = generatedPrompt.trim().length > 0;
  const showConfigNotice = apiConfig !== null && !apiConfig.configured && !demoMode;

  const handleCopy = async () => {
    if (!hasPrompt) return;
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      if (outputRef.current) {
        outputRef.current.select();
        document.execCommand("copy");
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }
    }
  };

  const handleEditFocus = () => {
    if (outputRef.current) {
      outputRef.current.focus();
      const len = outputRef.current.value.length;
      outputRef.current.setSelectionRange(len, len);
    }
  };

  const handleSaveClick = () => {
    onSave();
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1800);
  };

  const handleDownloadTxt = () => {
    if (!hasPrompt) return;
    const blob = new Blob([generatedPrompt], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `prompt-studio-${stamp}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleApplyClarifications = () => {
    const answered: ClarificationAnswer[] = pendingQuestions.map((question, index) => ({
      question,
      answer: (draftAnswers[index] ?? "").trim(),
    }));
    onClarificationsChange(answered);
    setDraftAnswers({});
    onGenerate({ clarifications: answered, forceGenerate: true });
  };

  const handleSkipClarifications = () => {
    setDraftAnswers({});
    onGenerate({ skipClarifications: true, forceGenerate: true });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      if (input.trim() && !isGenerating) {
        onGenerate();
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
        <div>
          <h1 className="text-[26px] md:text-[28px] font-semibold tracking-tight text-primary leading-tight">
            Prompt Studio
          </h1>
          <p className="mt-1 text-[14.5px] text-secondary">
            Turn your rough ideas into clear, professional prompts.
          </p>
        </div>

        {demoMode && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="apple-focus self-start sm:self-auto text-[13px] text-secondary hover:text-primary transition-colors"
          >
            Demonstration Mode
          </button>
        )}
      </div>

      {/* Concise workspace notice when API configuration prevents generation */}
      {showConfigNotice && !error && (
        <div
          role="status"
          className="rounded-lg border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 bg-elevated/70"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <span className="text-[13px] text-secondary">
            AI API key not configured. Configure it in Settings or use Demonstration Mode.
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onEnableDemoMode}
              className="apple-focus rounded-md px-2.5 py-1 text-[12.5px] font-medium text-accent hover:bg-[var(--bg-hover)] transition-colors"
            >
              Use Demonstration Mode
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="apple-focus rounded-md px-2 py-1 text-[12.5px] font-medium text-secondary hover:text-primary transition-colors"
            >
              Settings
            </button>
          </div>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border px-3.5 py-2.5 text-[13px] flex flex-wrap items-center justify-between gap-2 bg-elevated/60"
          style={{ borderColor: "var(--danger)" }}
        >
          <span style={{ color: "var(--danger)" }}>{error}</span>
          {errorCode === "API_KEY_MISSING" && !demoMode && (
            <button
              type="button"
              onClick={onEnableDemoMode}
              className="apple-focus rounded-md px-2.5 py-1 text-[12.5px] font-medium text-accent hover:bg-[var(--bg-hover)] transition-colors"
            >
              Use Demonstration Mode
            </button>
          )}
        </div>
      )}

      {/* Unified two-pane editing workspace */}
      <div
        className="grid grid-cols-1 lg:grid-cols-2 rounded-xl border bg-canvas overflow-hidden divide-y lg:divide-y-0 lg:divide-x"
        style={{
          borderColor: "var(--border-hairline)",
          // Tailwind divide color via CSS variable
          ["--tw-divide-opacity" as string]: 1,
        }}
      >
        {/* Left pane — Your Idea */}
        <section
          aria-labelledby="your-idea-heading"
          className="flex flex-col min-h-[380px] lg:min-h-[480px] focus-within:bg-[var(--bg-elevated)]/20 transition-colors"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div
            className="flex items-center justify-between px-5 py-3 border-b"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <h2
              id="your-idea-heading"
              className="text-[13px] font-medium text-secondary"
            >
              Your Idea
            </h2>
            {input.length > 0 && (
              <button
                type="button"
                onClick={onClearInput}
                disabled={isGenerating}
                className="apple-focus rounded-md px-2 py-0.5 text-[12.5px] text-secondary hover:text-primary hover:bg-[var(--bg-hover)] disabled:opacity-40 transition-colors"
              >
                Clear
              </button>
            )}
          </div>

          <textarea
            aria-label="Your Idea"
            value={input}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe what you want to achieve in your own words…"
            className="w-full flex-1 min-h-[260px] resize-none bg-transparent px-5 py-4 text-[15px] leading-[1.6] text-primary placeholder:text-tertiary focus:outline-none"
          />

          {/* Clarification Questions */}
          {pendingQuestions.length > 0 && (
            <div
              className="mx-4 mb-4 rounded-lg border p-3.5 space-y-3 bg-elevated/70"
              style={{ borderColor: "var(--border-hairline)" }}
            >
              <div className="text-[13px] font-medium text-primary">
                A few quick questions to tailor your prompt
              </div>
              <div className="space-y-2.5">
                {pendingQuestions.map((question, index) => (
                  <div key={question} className="space-y-1">
                    <label
                      htmlFor={`clarification-${index}`}
                      className="block text-[12.5px] text-secondary"
                    >
                      {question}
                    </label>
                    <input
                      id={`clarification-${index}`}
                      type="text"
                      value={draftAnswers[index] ?? ""}
                      onChange={(e) =>
                        setDraftAnswers((prev) => ({
                          ...prev,
                          [index]: e.target.value,
                        }))
                      }
                      placeholder="Optional answer…"
                      className="apple-focus w-full rounded-md border bg-canvas px-2.5 py-1.5 text-[13.5px] text-primary placeholder:text-tertiary"
                      style={{ borderColor: "var(--border-hairline)" }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleApplyClarifications}
                  disabled={isGenerating}
                  className="apple-focus rounded-lg px-3 py-1.5 text-[12.5px] font-medium bg-accent text-white hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50 transition-all"
                >
                  Apply &amp; Generate
                </button>
                <button
                  type="button"
                  onClick={handleSkipClarifications}
                  disabled={isGenerating}
                  className="apple-focus rounded-lg px-3 py-1.5 text-[12.5px] font-medium text-secondary hover:text-primary hover:bg-[var(--bg-hover)] disabled:opacity-50 transition-colors"
                >
                  Skip &amp; Generate
                </button>
              </div>
            </div>
          )}

          {pendingQuestions.length === 0 && clarifications.length > 0 && (
            <div className="px-5 pb-2 text-[12px] text-tertiary">
              Using {clarifications.filter((c) => c.answer.trim()).length} clarification{" "}
              {clarifications.filter((c) => c.answer.trim()).length === 1
                ? "answer"
                : "answers"}
            </div>
          )}

          {/* Bottom bar */}
          <div
            className="flex items-center justify-between gap-3 px-5 py-3 border-t bg-elevated/35"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <span className="text-[12px] text-tertiary hidden sm:inline">
              ⌘Enter / Ctrl+Enter
            </span>
            <button
              type="button"
              onClick={() => onGenerate()}
              disabled={!input.trim() || isGenerating}
              className="apple-focus ml-auto rounded-lg px-4 py-1.5 text-[13.5px] font-medium bg-accent text-white hover:bg-accent-hover active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              {isGenerating ? "Generating…" : "Generate Prompt"}
            </button>
          </div>
        </section>

        {/* Right pane — Generated Prompt */}
        <section
          aria-labelledby="generated-prompt-heading"
          className="flex flex-col min-h-[380px] lg:min-h-[480px] focus-within:bg-[var(--bg-elevated)]/20 transition-colors"
          style={{ borderColor: "var(--border-hairline)" }}
        >
          <div
            className="flex items-center justify-between px-5 py-3 border-b"
            style={{ borderColor: "var(--border-hairline)" }}
          >
            <h2
              id="generated-prompt-heading"
              className="text-[13px] font-medium text-secondary"
            >
              Generated Prompt
            </h2>
            {hasPrompt && !isGenerating && (
              <span className="text-[12px] text-tertiary">
                {justSaved ? "Saved to History" : isSaved ? "Saved" : "Ready"}
              </span>
            )}
          </div>

          {isGenerating ? (
            <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center px-6 py-10 text-center">
              <div
                className="w-4 h-4 rounded-full border-[1.75px] border-t-transparent animate-spin mb-3"
                style={{ borderColor: "var(--accent)", borderTopColor: "transparent" }}
                aria-hidden="true"
              />
              <p className="text-[14px] font-medium text-primary">
                Crafting your prompt…
              </p>
              <p className="mt-1 text-[13px] text-secondary">
                Structuring Role, Input, Steps, Expectation, and Narrowing.
              </p>
            </div>
          ) : hasPrompt ? (
            <textarea
              ref={outputRef}
              aria-label="Generated Prompt"
              value={generatedPrompt}
              onChange={(e) => onGeneratedPromptChange(e.target.value)}
              className="w-full flex-1 min-h-[260px] resize-none bg-transparent px-5 py-4 text-[14.5px] leading-[1.65] text-primary focus:outline-none"
            />
          ) : (
            <div className="flex-1 min-h-[260px] flex flex-col items-center justify-center px-6 py-10 text-center">
              <p className="text-[14.5px] font-medium text-secondary">
                Your structured prompt will appear here.
              </p>
              <p className="mt-1 max-w-xs text-[13px] text-tertiary">
                Describe your goal on the left and click Generate Prompt.
              </p>
            </div>
          )}

          {/* Restrained macOS-style output toolbar */}
          {hasPrompt && !isGenerating ? (
            <div
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t bg-elevated/35"
              style={{ borderColor: "var(--border-hairline)" }}
              role="toolbar"
              aria-label="Prompt actions"
            >
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="apple-focus inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-medium text-primary hover:bg-[var(--bg-hover)] active:scale-[0.98] transition-all"
                >
                  <svg className="w-3.5 h-3.5 text-secondary" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
                    <rect x="5.25" y="5.25" width="8.5" height="8.5" rx="1.5" />
                    <path d="M10.75 5.25V3.75a1.5 1.5 0 0 0-1.5-1.5h-5.5a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
                  </svg>
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleEditFocus}
                  className="apple-focus inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--bg-hover)] active:scale-[0.98] transition-all"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
                    <path d="M11.25 2.5l2.25 2.25-7.75 7.75H3.5v-2.25l7.75-7.75z" strokeLinejoin="round" />
                  </svg>
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onGenerate({
                      clarifications,
                      forceGenerate: true,
                    })
                  }
                  className="apple-focus inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--bg-hover)] active:scale-[0.98] transition-all"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
                    <path d="M13.25 8a5.25 5.25 0 1 1-1.35-3.5" strokeLinecap="round" />
                    <path d="M13.25 2.75v2.5h-2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span>Regenerate</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={handleSaveClick}
                  className="apple-focus inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-medium text-accent hover:bg-[var(--bg-hover)] active:scale-[0.98] transition-all"
                >
                  <span>{justSaved ? "Saved" : "Save"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  aria-label="Download as TXT"
                  className="apple-focus inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--bg-hover)] active:scale-[0.98] transition-all"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.45" aria-hidden="true">
                    <path d="M8 2.5v7.25M5.25 7.25 8 10l2.75-2.75M3 12.75h10" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  <span>Download</span>
                </button>
              </div>
            </div>
          ) : (
            <div
              className="h-[49px] px-5 border-t bg-elevated/35 hidden lg:block"
              style={{ borderColor: "var(--border-hairline)" }}
              aria-hidden="true"
            />
          )}
        </section>
      </div>
    </div>
  );
}
