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
  fallbackNotice: string | null;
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
  fallbackNotice,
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
    <div className="space-y-4">
      {/* Compact heading */}
      <div>
        <h1 className="text-[26px] font-semibold tracking-tight text-primary leading-snug">
          Prompt Studio
        </h1>
        <p className="mt-0.5 text-[13px] text-secondary">
          Turn your rough ideas into clear, professional prompts.
        </p>
      </div>

      {/* Concise notice when configuration prevents generation */}
      {showConfigNotice && !error && (
        <div
          role="status"
          className="rounded-[10px] border px-3.5 py-2 flex flex-wrap items-center justify-between gap-3 bg-editor"
          style={{ borderColor: "var(--hairline-separator)" }}
        >
          <span className="text-[13px] text-secondary">
            Gemini API key not configured. Add it in Settings or preview with Demonstration Mode.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onEnableDemoMode}
              className="apple-focus rounded-md px-2.5 py-1 text-[13px] font-medium text-accent hover:bg-[var(--hover-bg)] transition-colors duration-150"
            >
              Use Demonstration Mode
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="apple-focus rounded-md px-2 py-1 text-[13px] font-medium text-secondary hover:text-primary transition-colors duration-150"
            >
              Settings
            </button>
          </div>
        </div>
      )}

      {/* Fallback notice */}
      {fallbackNotice && !error && (
        <div
          role="status"
          className="rounded-[10px] border px-3.5 py-2 text-[13px] text-secondary bg-editor"
          style={{ borderColor: "var(--hairline-separator)" }}
        >
          {fallbackNotice}
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="rounded-[10px] border px-3.5 py-2.5 text-[13px] flex flex-wrap items-center justify-between gap-2 bg-editor"
          style={{ borderColor: "var(--destructive-color)" }}
        >
          <span style={{ color: "var(--destructive-color)" }}>{error}</span>
          {errorCode === "API_KEY_MISSING" && !demoMode && (
            <button
              type="button"
              onClick={onEnableDemoMode}
              className="apple-focus rounded-md px-2.5 py-1 text-[13px] font-medium text-accent hover:bg-[var(--hover-bg)] transition-colors duration-150"
            >
              Use Demonstration Mode
            </button>
          )}
        </div>
      )}

      {/* Restrained unified white editor surface (~520px height on desktop) */}
      <div
        className="grid grid-cols-1 lg:grid-cols-2 lg:h-[520px] rounded-[11px] border bg-editor overflow-hidden divide-y lg:divide-y-0 lg:divide-x"
        style={{ borderColor: "var(--hairline-separator)" }}
      >
        {/* Left pane — Your Idea */}
        <section
          aria-labelledby="your-idea-heading"
          className="flex flex-col min-h-[280px] lg:min-h-0"
          style={{ borderColor: "var(--hairline-separator)" }}
        >
          <div
            className="flex items-center justify-between px-5 h-10 shrink-0 border-b"
            style={{ borderColor: "var(--hairline-separator)" }}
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
                className="apple-focus rounded-md px-2 py-0.5 text-[12.5px] text-secondary hover:text-primary hover:bg-[var(--hover-bg)] disabled:opacity-40 transition-colors duration-150"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex-1 min-h-0 flex flex-col focus-within:ring-2 focus-within:ring-inset focus-within:ring-[var(--focus-ring)] transition-shadow duration-150">
            <textarea
              aria-label="Your Idea"
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Describe what you want to achieve…"
              className="w-full flex-1 min-h-[190px] resize-none bg-transparent px-5 py-4 text-[15px] leading-[1.6] text-primary placeholder:text-tertiary focus:outline-none"
            />
          </div>

          {/* Clarification Questions */}
          {pendingQuestions.length > 0 && (
            <div
              className="mx-4 mb-3 rounded-lg border p-3.5 space-y-2.5 bg-elevated"
              style={{ borderColor: "var(--hairline-separator)" }}
            >
              <div className="text-[13px] font-medium text-primary">
                A few quick questions to tailor your prompt
              </div>
              <div className="space-y-2">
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
                      className="apple-focus w-full rounded-md border bg-editor px-2.5 py-1.5 text-[13.5px] text-primary placeholder:text-tertiary"
                      style={{ borderColor: "var(--hairline-separator)" }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={handleApplyClarifications}
                  disabled={isGenerating}
                  className="apple-focus rounded-md px-3 py-1.5 text-[13px] font-medium bg-accent text-white hover:bg-accent-hover active:scale-[0.98] disabled:opacity-45 transition-all duration-150"
                >
                  Apply &amp; Generate
                </button>
                <button
                  type="button"
                  onClick={handleSkipClarifications}
                  disabled={isGenerating}
                  className="apple-focus rounded-md px-3 py-1.5 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] disabled:opacity-45 transition-colors duration-150"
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

          {/* Attached bottom action bar */}
          <div
            className="flex items-center justify-between gap-3 px-5 h-12 shrink-0 border-t"
            style={{ borderColor: "var(--hairline-separator)" }}
          >
            <span className="text-[12px] text-tertiary hidden sm:inline">
              ⌘Enter / Ctrl+Enter
            </span>
            <button
              type="button"
              onClick={() => onGenerate()}
              disabled={!input.trim() || isGenerating}
              className="apple-focus ml-auto rounded-md px-4 py-1.5 text-[13.5px] font-medium bg-accent text-white hover:bg-accent-hover active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-150"
            >
              {isGenerating ? "Generating…" : "Generate Prompt"}
            </button>
          </div>
        </section>

        {/* Right pane — Generated Prompt */}
        <section
          aria-labelledby="generated-prompt-heading"
          className="flex flex-col min-h-[280px] lg:min-h-0"
          style={{ borderColor: "var(--hairline-separator)" }}
        >
          <div
            className="flex items-center justify-between px-5 h-10 shrink-0 border-b"
            style={{ borderColor: "var(--hairline-separator)" }}
          >
            <h2
              id="generated-prompt-heading"
              className="text-[13px] font-medium text-secondary"
            >
              Generated Prompt
            </h2>
            {hasPrompt && !isGenerating && (
              <span className="text-[12px] text-tertiary">
                {justSaved
                  ? "Saved to History"
                  : isSaved
                  ? "Saved"
                  : fallbackNotice
                  ? "Local RISEN fallback"
                  : "Ready"}
              </span>
            )}
          </div>

          {isGenerating ? (
            <div
              role="status"
              aria-live="polite"
              className="flex-1 min-h-[200px] flex flex-col items-center justify-center px-6 py-8 text-center"
            >
              <div
                className="w-4 h-4 rounded-full border-[1.75px] border-t-transparent animate-spin mb-2.5"
                style={{ borderColor: "var(--accent-color)", borderTopColor: "transparent" }}
                aria-hidden="true"
              />
              <p className="text-[14px] font-medium text-primary">
                Crafting your prompt…
              </p>
              <p className="mt-0.5 text-[13px] text-secondary">
                Applying the RISEN framework.
              </p>
            </div>
          ) : hasPrompt ? (
            <div className="flex-1 min-h-0 flex flex-col focus-within:ring-2 focus-within:ring-inset focus-within:ring-[var(--focus-ring)] transition-shadow duration-150">
              <textarea
                ref={outputRef}
                aria-label="Generated Prompt"
                value={generatedPrompt}
                onChange={(e) => onGeneratedPromptChange(e.target.value)}
                className="w-full flex-1 min-h-[200px] resize-none bg-transparent px-5 py-4 text-[15px] leading-[1.6] text-primary focus:outline-none"
              />
            </div>
          ) : (
            <div className="flex-1 min-h-[200px] flex flex-col items-center justify-center px-6 py-8 text-center">
              <p className="text-[14px] font-medium text-secondary">
                Your structured prompt will appear here.
              </p>
              <p className="mt-1 text-[13px] text-tertiary">
                Write your idea on the left and select Generate Prompt.
              </p>
            </div>
          )}

          {/* Compact bottom toolbar */}
          {hasPrompt && !isGenerating ? (
            <div
              className="flex flex-wrap items-center justify-between gap-2 px-4 h-12 shrink-0 border-t"
              style={{ borderColor: "var(--hairline-separator)" }}
              role="toolbar"
              aria-label="Prompt actions"
            >
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="apple-focus inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-medium text-primary hover:bg-[var(--hover-bg)] active:scale-[0.98] transition-all duration-150"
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
                  className="apple-focus inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] active:scale-[0.98] transition-all duration-150"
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
                  className="apple-focus inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] active:scale-[0.98] transition-all duration-150"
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
                  className="apple-focus inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-medium text-accent hover:bg-[var(--hover-bg)] active:scale-[0.98] transition-all duration-150"
                >
                  <span>{justSaved ? "Saved" : "Save"}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  aria-label="Download as TXT"
                  className="apple-focus inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] active:scale-[0.98] transition-all duration-150"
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
              className="h-12 shrink-0 px-5 border-t hidden lg:block"
              style={{ borderColor: "var(--hairline-separator)" }}
              aria-hidden="true"
            />
          )}
        </section>
      </div>
    </div>
  );
}
