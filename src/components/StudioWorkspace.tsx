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
  const showSetupBanner = apiConfig !== null && !apiConfig.configured && !demoMode;

  const handleCopy = async () => {
    if (!hasPrompt) return;
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback if clipboard API is unavailable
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-[28px] md:text-[32px] font-semibold tracking-tight text-primary leading-tight">
            Prompt Studio
          </h1>
          <p className="mt-1 text-[15px] text-secondary">
            Turn your rough ideas into clear, professional prompts.
          </p>
        </div>

        {demoMode && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="apple-focus self-start sm:self-auto text-[13px] text-secondary hover:text-primary transition-colors"
          >
            Demonstration Mode · Settings
          </button>
        )}
      </div>

      {/* Helpful setup notice when no API key is configured */}
      {showSetupBanner && (
        <div
          role="status"
          className="rounded-xl border bg-surface px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          style={{
            borderColor: "var(--border-subtle)",
            boxShadow: "var(--shadow-panel)",
          }}
        >
          <div className="text-[13px] text-secondary">
            <span className="font-medium text-primary">AI API key not configured.</span>{" "}
            Add <code className="font-mono text-[12px]">AI_API_KEY</code> to{" "}
            <code className="font-mono text-[12px]">.env.local</code>, or preview the
            app using Demonstration Mode.
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onEnableDemoMode}
              className="apple-focus rounded-lg px-3 py-1.5 text-[13px] font-medium bg-[var(--bg-surface-secondary)] text-primary hover:opacity-85 active:scale-[0.98] transition-all"
            >
              Use Demonstration Mode
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="apple-focus rounded-lg px-3 py-1.5 text-[13px] font-medium text-secondary hover:text-primary transition-colors"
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
          className="rounded-xl border px-4 py-3 text-[13px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-surface"
          style={{ borderColor: "var(--danger)" }}
        >
          <span style={{ color: "var(--danger)" }}>{error}</span>
          {errorCode === "API_KEY_MISSING" && !demoMode && (
            <button
              type="button"
              onClick={onEnableDemoMode}
              className="apple-focus self-start sm:self-auto rounded-lg px-3 py-1 text-[13px] font-medium bg-[var(--bg-surface-secondary)] text-primary hover:opacity-85 transition-opacity"
            >
              Enable Demonstration Mode
            </button>
          )}
        </div>
      )}

      {/* Two-panel primary workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left panel — Your Idea */}
        <section
          aria-labelledby="your-idea-heading"
          className="flex flex-col rounded-2xl border bg-surface p-5"
          style={{
            borderColor: "var(--border-subtle)",
            boxShadow: "var(--shadow-panel)",
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <h2
              id="your-idea-heading"
              className="text-[15px] font-semibold text-primary"
            >
              Your Idea
            </h2>
            {input.length > 0 && (
              <button
                type="button"
                onClick={onClearInput}
                disabled={isGenerating}
                className="apple-focus rounded-md px-2 py-1 text-[13px] text-secondary hover:text-primary hover:bg-[var(--bg-surface-secondary)] disabled:opacity-40 transition-colors"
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
            className="apple-focus w-full flex-1 min-h-[260px] lg:min-h-[340px] resize-y rounded-xl border bg-[var(--bg-canvas)]/50 px-4 py-3.5 text-[15px] leading-relaxed text-primary placeholder:text-tertiary transition-colors"
            style={{ borderColor: "var(--border-subtle)" }}
          />

          {/* Clarification Questions (when input lacks essential details) */}
          {pendingQuestions.length > 0 && (
            <div
              className="mt-4 rounded-xl border p-4 space-y-3 bg-[var(--bg-surface-secondary)]/50"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <div className="text-[13px] font-medium text-primary">
                A few quick questions to tailor your prompt
              </div>
              <div className="space-y-2.5">
                {pendingQuestions.map((question, index) => (
                  <div key={question} className="space-y-1">
                    <label
                      htmlFor={`clarification-${index}`}
                      className="block text-[13px] text-secondary"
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
                      className="apple-focus w-full rounded-lg border bg-surface px-3 py-2 text-[14px] text-primary placeholder:text-tertiary"
                      style={{ borderColor: "var(--border-subtle)" }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleApplyClarifications}
                  disabled={isGenerating}
                  className="apple-focus rounded-lg px-3.5 py-2 text-[13px] font-medium bg-accent text-white hover:bg-accent-hover active:scale-[0.98] disabled:opacity-50 transition-all"
                >
                  Apply &amp; Generate
                </button>
                <button
                  type="button"
                  onClick={handleSkipClarifications}
                  disabled={isGenerating}
                  className="apple-focus rounded-lg px-3.5 py-2 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--bg-surface-secondary)] disabled:opacity-50 transition-colors"
                >
                  Skip &amp; Generate
                </button>
              </div>
            </div>
          )}

          {/* Previous clarification summary if regenerated */}
          {pendingQuestions.length === 0 && clarifications.length > 0 && (
            <div className="mt-3 text-[12px] text-tertiary">
              Using {clarifications.filter((c) => c.answer.trim()).length} clarification{" "}
              {clarifications.filter((c) => c.answer.trim()).length === 1
                ? "answer"
                : "answers"}
              .
            </div>
          )}

          <div className="mt-4 flex items-center justify-between gap-3">
            <span className="text-[12px] text-tertiary hidden sm:inline">
              Press Ctrl+Enter or Cmd+Enter to generate
            </span>
            <button
              type="button"
              onClick={() => onGenerate()}
              disabled={!input.trim() || isGenerating}
              className="apple-focus ml-auto rounded-xl px-5 py-2.5 text-[14px] font-medium bg-accent text-white hover:bg-accent-hover active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed transition-all"
            >
              {isGenerating ? "Generating…" : "Generate Prompt"}
            </button>
          </div>
        </section>

        {/* Right panel — Generated Prompt */}
        <section
          aria-labelledby="generated-prompt-heading"
          className="flex flex-col rounded-2xl border bg-surface p-5"
          style={{
            borderColor: "var(--border-subtle)",
            boxShadow: "var(--shadow-panel)",
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <h2
              id="generated-prompt-heading"
              className="text-[15px] font-semibold text-primary"
            >
              Generated Prompt
            </h2>
            {hasPrompt && !isGenerating && (
              <span className="text-[12px] text-tertiary">
                {justSaved ? "Saved to History" : isSaved ? "Saved" : "Ready to use"}
              </span>
            )}
          </div>

          {isGenerating ? (
            <div
              className="flex-1 min-h-[260px] lg:min-h-[340px] rounded-xl border bg-[var(--bg-canvas)]/40 flex flex-col items-center justify-center p-6 text-center"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <div
                className="w-5 h-5 rounded-full border-2 border-t-transparent animate-spin mb-3"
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
              className="apple-focus w-full flex-1 min-h-[260px] lg:min-h-[340px] resize-y rounded-xl border bg-[var(--bg-canvas)]/50 px-4 py-3.5 text-[14px] leading-relaxed text-primary transition-colors"
              style={{ borderColor: "var(--border-subtle)" }}
            />
          ) : (
            <div
              className="flex-1 min-h-[260px] lg:min-h-[340px] rounded-xl border bg-[var(--bg-canvas)]/40 flex flex-col items-center justify-center p-6 text-center"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <p className="text-[15px] font-medium text-secondary">
                Your structured prompt will appear here.
              </p>
              <p className="mt-1.5 max-w-xs text-[13px] text-tertiary">
                Describe your goal on the left and click Generate Prompt.
              </p>
            </div>
          )}

          {/* Output Actions */}
          {hasPrompt && !isGenerating && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="apple-focus rounded-lg px-3 py-1.5 text-[13px] font-medium bg-[var(--bg-surface-secondary)] text-primary hover:opacity-85 active:scale-[0.98] transition-all"
                >
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  onClick={handleEditFocus}
                  className="apple-focus rounded-lg px-3 py-1.5 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--bg-surface-secondary)] active:scale-[0.98] transition-all"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onGenerate({
                      clarifications,
                      forceGenerate: true,
                    })
                  }
                  className="apple-focus rounded-lg px-3 py-1.5 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--bg-surface-secondary)] active:scale-[0.98] transition-all"
                >
                  Regenerate
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSaveClick}
                  className="apple-focus rounded-lg px-3 py-1.5 text-[13px] font-medium text-accent hover:bg-[var(--bg-surface-secondary)] active:scale-[0.98] transition-all"
                >
                  {justSaved ? "Saved" : "Save"}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="apple-focus rounded-lg px-3 py-1.5 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--bg-surface-secondary)] active:scale-[0.98] transition-all"
                >
                  Download as TXT
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
