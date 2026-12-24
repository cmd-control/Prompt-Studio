"use client";

import { useEffect, useRef, useState } from "react";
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
  outputVisible: boolean;
  onToggleOutputVisible: (visible: boolean) => void;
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
  outputVisible,
  onToggleOutputVisible,
  onGenerate,
  onClearInput,
  onSave,
  onEnableDemoMode,
  onOpenSettings,
}: StudioWorkspaceProps) {
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [draftAnswers, setDraftAnswers] = useState<Record<number, string>>({});
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const outputRef = useRef<HTMLTextAreaElement>(null);

  const hasPrompt = generatedPrompt.trim().length > 0;
  const showOutputPanel = outputVisible && (hasPrompt || isGenerating);
  const showConfigNotice = apiConfig !== null && !apiConfig.configured && !demoMode;

  const isExpanded =
    composerExpanded || input.length > 0 || pendingQuestions.length > 0;

  useEffect(() => {
    if (composerExpanded && inputRef.current) {
      inputRef.current.focus();
    }
  }, [composerExpanded]);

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

  const handleComposerOpen = () => {
    if (!composerExpanded) {
      setComposerExpanded(true);
    }
  };

  return (
    <div className="h-full w-full flex flex-col justify-between md:justify-center items-center px-4 sm:px-8 md:pl-20 md:pr-8 pt-20 pb-20 md:pt-20 md:pb-8 overflow-hidden">
      {/* Hero heading directly over the sky — zero box/pill/card behind it */}
      <div
        className={`w-full max-w-5xl text-center transition-all duration-300 ${
          showOutputPanel
            ? "mb-5 md:mb-6"
            : isExpanded
            ? "mb-6 md:mb-8"
            : "mb-8 md:mb-10"
        }`}
      >
        <div className="relative inline-block">
          {/* Back echo copy — pale blue-white, blurred, offset downward */}
          <span
            aria-hidden="true"
            className={`font-display block select-none pointer-events-none font-semibold tracking-[-0.03em] leading-[1.06] ${
              showOutputPanel
                ? "text-[clamp(1.75rem,3.4vw,2.85rem)]"
                : "text-[clamp(2.1rem,4.7vw,4.15rem)]"
            }`}
            style={{
              color: "rgba(220, 236, 255, 0.56)",
              filter: "blur(13px)",
              transform: "translateY(9px)",
            }}
          >
            Your Personal AI Prompt Engineer
          </span>

          {/* Front sharp copy — warm ivory-white, lightly translucent */}
          <h1
            className={`font-display absolute inset-0 font-semibold tracking-[-0.03em] leading-[1.06] ${
              showOutputPanel
                ? "text-[clamp(1.75rem,3.4vw,2.85rem)]"
                : "text-[clamp(2.1rem,4.7vw,4.15rem)]"
            }`}
            style={{
              color: "rgba(253, 251, 247, 0.94)",
              textShadow: "0 2px 18px rgba(18, 28, 42, 0.34)",
            }}
          >
            Your Personal AI Prompt Engineer
          </h1>
        </div>

        <p
          className={`mx-auto max-w-2xl font-normal tracking-[-0.01em] ${
            showOutputPanel
              ? "mt-2 text-[13.5px] md:text-[15px]"
              : "mt-3 text-[14.5px] md:text-[17px]"
          }`}
          style={{
            color: "rgba(250, 247, 242, 0.9)",
            textShadow: "0 1px 10px rgba(16, 24, 34, 0.48)",
          }}
        >
          Turn unfinished thoughts into precise prompts that get better results.
        </p>
      </div>

      {/* Concise status notices (non-blocking, compact) */}
      {(showConfigNotice || error || fallbackNotice) && (
        <div className="w-full max-w-5xl mb-3 space-y-2 animate-fade-soft">
          {showConfigNotice && !error && (
            <div
              role="status"
              className="glass-bar rounded-full px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[12.5px]"
            >
              <span className="text-primary">
                Gemini API key not configured. Add it in Settings or preview with Demonstration Mode.
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onEnableDemoMode}
                  className="apple-focus rounded-full px-2.5 py-0.5 font-medium text-accent hover:bg-[var(--hover-bg)] transition-colors"
                >
                  Use Demo Mode
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="apple-focus rounded-full px-2 py-0.5 font-medium text-secondary hover:text-primary transition-colors"
                >
                  Settings
                </button>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="glass-bar rounded-2xl px-4 py-2 text-[12.5px] flex flex-wrap items-center justify-between gap-2"
              style={{ borderColor: "var(--destructive-color)" }}
            >
              <span className="font-medium" style={{ color: "var(--destructive-color)" }}>
                {error}
              </span>
              {errorCode === "API_KEY_MISSING" && !demoMode && (
                <button
                  type="button"
                  onClick={onEnableDemoMode}
                  className="apple-focus rounded-full px-2.5 py-0.5 font-medium text-accent hover:bg-[var(--hover-bg)] transition-colors"
                >
                  Use Demo Mode
                </button>
              )}
            </div>
          )}

          {fallbackNotice && !error && (
            <div
              role="status"
              className="glass-bar rounded-full px-4 py-1.5 text-[12.5px] text-primary"
            >
              {fallbackNotice}
            </div>
          )}
        </div>
      )}

      {/* Main floating workspace: composer + optional generated output panel */}
      <div
        className={`w-full max-w-5xl min-h-0 flex flex-col ${
          showOutputPanel
            ? "lg:flex-row lg:items-stretch gap-4 flex-1 max-h-[420px] md:max-h-[440px]"
            : "items-center"
        }`}
      >
        {/* Floating Prompt Composer */}
        <section
          aria-label="Prompt composer"
          onClick={handleComposerOpen}
          className={`glass-composer w-full flex flex-col transition-all duration-300 ease-out overflow-hidden ${
            showOutputPanel
              ? "lg:w-[44%] rounded-[24px] min-h-[180px] lg:min-h-0 lg:h-full"
              : isExpanded
              ? "max-w-3xl rounded-[26px]"
              : "max-w-2xl rounded-[30px] cursor-text"
          }`}
        >
          {isExpanded || showOutputPanel ? (
            <div className="flex flex-col h-full min-h-0">
              <div className="flex items-center justify-between px-5 pt-3.5 pb-1 shrink-0">
                <span className="text-[12px] font-medium text-secondary">
                  Your Idea
                </span>
                <div className="flex items-center gap-2">
                  {input.length > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClearInput();
                      }}
                      disabled={isGenerating}
                      className="apple-focus rounded-full px-2.5 py-0.5 text-[12px] text-secondary hover:text-primary hover:bg-[var(--hover-bg)] disabled:opacity-40 transition-colors"
                    >
                      Clear
                    </button>
                  )}
                  {!showOutputPanel && input.length === 0 && pendingQuestions.length === 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setComposerExpanded(false);
                      }}
                      className="apple-focus rounded-full px-2.5 py-0.5 text-[12px] text-secondary hover:text-primary hover:bg-[var(--hover-bg)] transition-colors"
                    >
                      Collapse
                    </button>
                  )}
                </div>
              </div>

              <textarea
                ref={inputRef}
                aria-label="Describe what you want to create, solve, or understand"
                value={input}
                onChange={(e) => onInputChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Describe what you want to create, solve, or understand…"
                className={`soft-scroll w-full resize-none bg-transparent px-5 py-2 text-[14.5px] leading-[1.6] text-primary placeholder:text-tertiary focus:outline-none overflow-y-auto ${
                  showOutputPanel ? "flex-1 min-h-[110px]" : "h-[160px] md:h-[220px]"
                }`}
              />

              {/* Clarification Questions (compact, internally scrollable) */}
              {pendingQuestions.length > 0 && (
                <div
                  className="mx-4 mb-2 rounded-2xl border p-3 space-y-2 max-h-[155px] overflow-y-auto soft-scroll animate-fade-soft"
                  style={{
                    backgroundColor: "var(--glass-ivory)",
                    borderColor: "var(--glass-border-subtle)",
                  }}
                >
                  <div className="text-[12px] font-semibold text-primary">
                    Quick questions to sharpen your prompt
                  </div>
                  <div className="space-y-2">
                    {pendingQuestions.map((question, index) => (
                      <div key={question} className="space-y-0.5">
                        <label
                          htmlFor={`clarification-${index}`}
                          className="block text-[12px] text-secondary"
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
                          className="apple-focus w-full rounded-xl border bg-white/75 dark:bg-black/25 px-3 py-1.5 text-[13px] text-primary placeholder:text-tertiary"
                          style={{ borderColor: "var(--glass-border-subtle)" }}
                        />
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleApplyClarifications();
                      }}
                      disabled={isGenerating}
                      className="apple-focus rounded-full px-3.5 py-1 text-[12.5px] font-medium text-white active:scale-95 disabled:opacity-45 transition-all"
                      style={{ backgroundColor: "var(--accent-color)" }}
                    >
                      Apply &amp; Generate
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSkipClarifications();
                      }}
                      disabled={isGenerating}
                      className="apple-focus rounded-full px-3 py-1 text-[12.5px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] disabled:opacity-45 transition-colors"
                    >
                      Skip &amp; Generate
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom action row */}
              <div
                className="flex items-center justify-between gap-3 px-4 py-2.5 border-t shrink-0"
                style={{ borderColor: "var(--glass-border-subtle)" }}
              >
                <span className="text-[11.5px] text-tertiary truncate">
                  {pendingQuestions.length === 0 && clarifications.length > 0
                    ? `Using ${clarifications.filter((c) => c.answer.trim()).length} clarification answers`
                    : "Prompt Studio will structure your idea using RISEN."}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  {hasPrompt && !showOutputPanel && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleOutputVisible(true);
                      }}
                      className="apple-focus rounded-full px-3 py-1.5 text-[12px] font-medium text-accent hover:bg-[var(--hover-bg)] transition-colors"
                    >
                      Show Result
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onGenerate();
                    }}
                    disabled={!input.trim() || isGenerating}
                    aria-label="Generate Prompt"
                    className="apple-focus inline-flex items-center justify-center gap-1.5 rounded-full h-9 px-4 text-[13px] font-medium text-white active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    style={{ backgroundColor: "var(--accent-color)" }}
                  >
                    {isGenerating ? (
                      <span
                        className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                        <path d="M8 12.5V3.5M4.25 7.25 8 3.5l3.75 3.75" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                    <span>{isGenerating ? "Generating" : "Send"}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Collapsed ChatGPT-style floating composer */
            <div className="flex items-center gap-3 px-5 py-3.5">
              <div className="flex-1 min-w-0">
                <div className="text-[14.5px] text-secondary truncate">
                  Describe what you want to create, solve, or understand…
                </div>
                <div className="mt-0.5 text-[11.5px] text-tertiary truncate">
                  Prompt Studio will structure your idea using RISEN.
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setComposerExpanded(true);
                }}
                aria-label="Open prompt editor"
                className="apple-focus flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white active:scale-95 transition-all hover:opacity-90"
                style={{ backgroundColor: "var(--accent-color)" }}
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M8 12.5V3.5M4.25 7.25 8 3.5l3.75 3.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          )}
        </section>

        {/* Generated Prompt Floating Panel */}
        {showOutputPanel && (
          <section
            aria-labelledby="generated-prompt-heading"
            className="glass-panel animate-panel-reveal w-full lg:w-[56%] flex-1 min-h-0 flex flex-col rounded-[24px] overflow-hidden"
          >
            <div
              className="flex items-center justify-between px-5 py-3 border-b shrink-0"
              style={{ borderColor: "var(--glass-border-subtle)" }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <h2
                  id="generated-prompt-heading"
                  className="text-[13.5px] font-semibold text-primary truncate"
                >
                  Generated Prompt
                </h2>
                {hasPrompt && !isGenerating && (
                  <span className="text-[11.5px] text-tertiary shrink-0">
                    {justSaved
                      ? "Saved to History"
                      : isSaved
                      ? "Saved"
                      : demoMode
                      ? "Demo Mode"
                      : "Ready"}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => onToggleOutputVisible(false)}
                aria-label="Close generated prompt panel"
                className="apple-focus flex h-7 w-7 items-center justify-center rounded-full text-secondary hover:text-primary hover:bg-[var(--hover-bg)] transition-colors"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            {isGenerating ? (
              <div
                role="status"
                aria-live="polite"
                className="flex-1 min-h-[160px] flex flex-col items-center justify-center px-6 py-8 text-center"
              >
                <div
                  className="w-5 h-5 rounded-full border-2 border-t-transparent animate-spin mb-3"
                  style={{ borderColor: "var(--accent-color)", borderTopColor: "transparent" }}
                  aria-hidden="true"
                />
                <p className="text-[14px] font-medium text-primary">
                  Crafting your prompt…
                </p>
                <p className="mt-0.5 text-[12.5px] text-secondary">
                  Structuring your idea with RISEN.
                </p>
              </div>
            ) : (
              <textarea
                ref={outputRef}
                aria-label="Generated Prompt"
                value={generatedPrompt}
                onChange={(e) => onGeneratedPromptChange(e.target.value)}
                className="soft-scroll flex-1 min-h-[140px] w-full resize-none bg-transparent px-5 py-3.5 text-[14px] leading-[1.65] text-primary focus:outline-none overflow-y-auto"
              />
            )}

            {hasPrompt && !isGenerating && (
              <div
                role="toolbar"
                aria-label="Prompt actions"
                className="flex flex-wrap items-center justify-between gap-1.5 px-4 py-2.5 border-t shrink-0"
                style={{ borderColor: "var(--glass-border-subtle)" }}
              >
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="apple-focus inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-medium text-primary hover:bg-[var(--hover-bg)] active:scale-95 transition-all"
                  >
                    <svg className="w-3.5 h-3.5 text-secondary" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                      <rect x="5.25" y="5.25" width="8.5" height="8.5" rx="1.5" />
                      <path d="M10.75 5.25V3.75a1.5 1.5 0 0 0-1.5-1.5h-5.5a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5h1.5" />
                    </svg>
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleEditFocus}
                    className="apple-focus inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] active:scale-95 transition-all"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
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
                    className="apple-focus inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] active:scale-95 transition-all"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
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
                    className="apple-focus inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-medium text-accent hover:bg-[var(--hover-bg)] active:scale-95 transition-all"
                  >
                    <span>{justSaved ? "Saved" : "Save"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    aria-label="Download as TXT"
                    className="apple-focus inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12.5px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] active:scale-95 transition-all"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                      <path d="M8 2.5v7.25M5.25 7.25 8 10l2.75-2.75M3 12.75h10" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span>Download</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
