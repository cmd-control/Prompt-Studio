"use client";

import { useEffect, useRef, useState } from "react";
import type { ApiConfigStatus, ClarificationAnswer } from "@/types/prompt";

interface StudioWorkspaceProps {
  input: string;
  onInputChange: (value: string) => void;
  generatedPrompt: string;
  onGeneratedPromptChange: (value: string) => void;
  clarifications: ClarificationAnswer[];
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

function canHoverPointer(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}

export function StudioWorkspace({
  input,
  onInputChange,
  generatedPrompt,
  onGeneratedPromptChange,
  clarifications,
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
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [copied, setCopied] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const outputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const hasPrompt = generatedPrompt.trim().length > 0;
  const showOutputPanel = outputVisible && (hasPrompt || isGenerating);
  const showConfigNotice = apiConfig !== null && !apiConfig.configured && !demoMode;

  const isExpanded = isMobile || hovered || focused || input.length > 0 || showOutputPanel;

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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      if (input.trim() && !isGenerating) {
        onGenerate();
      }
    }
  };

  return (
    <div
      className={`h-full w-full flex flex-col justify-start items-center px-3 sm:px-8 md:pl-20 md:pr-8 pb-28 md:pb-6 transition-all duration-300 ${
        showOutputPanel
          ? "pt-[21vh] sm:pt-[25vh] lg:pt-[31vh] overflow-y-auto soft-scroll lg:overflow-hidden"
          : "pt-[44vh] sm:pt-[50vh] md:pt-[55vh] overflow-y-auto soft-scroll md:overflow-hidden"
      }`}
    >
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
                  className="apple-focus touch-manipulation cursor-pointer rounded-full px-3 py-1 font-medium text-accent hover:bg-[var(--hover-bg)] transition-colors"
                >
                  Use Demo Mode
                </button>
                <button
                  type="button"
                  onClick={onOpenSettings}
                  className="apple-focus touch-manipulation cursor-pointer rounded-full px-2.5 py-1 font-medium text-secondary hover:text-primary transition-colors"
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
                  className="apple-focus touch-manipulation cursor-pointer rounded-full px-3 py-1 font-medium text-accent hover:bg-[var(--hover-bg)] transition-colors"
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
            ? "lg:flex-row lg:items-stretch gap-3 sm:gap-4 lg:flex-1 lg:max-h-[440px]"
            : "items-center"
        }`}
      >
        {/* Floating Prompt Composer — textarea is always mounted for instant mobile tap & focus */}
        <section
          aria-label="Prompt composer"
          onMouseEnter={() => {
            if (canHoverPointer()) setHovered(true);
          }}
          onMouseLeave={() => {
            if (canHoverPointer()) setHovered(false);
          }}
          className={`glass-composer relative z-20 pointer-events-auto touch-manipulation w-full flex flex-col transition-all duration-300 ease-out overflow-hidden ${
            showOutputPanel
              ? "lg:w-[44%] rounded-[22px] sm:rounded-[24px] min-h-[160px] lg:min-h-0 lg:h-full"
              : isExpanded
              ? "max-w-3xl rounded-[24px] sm:rounded-[26px]"
              : "max-w-2xl rounded-[28px] sm:rounded-[30px]"
          }`}
        >
          {/* Header row (smoothly revealed when expanded) */}
          {isExpanded && (
            <div className="flex items-center justify-between px-5 pt-3 pb-0.5 shrink-0">
              <span className="text-[12px] font-medium text-secondary">
                Your Idea
              </span>
              <div className="flex items-center gap-2">
                {input.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onClearInput();
                      inputRef.current?.focus();
                    }}
                    disabled={isGenerating}
                    className="apple-focus touch-manipulation cursor-pointer rounded-full px-3 py-1 text-[12px] text-secondary hover:text-primary hover:bg-[var(--hover-bg)] disabled:opacity-40 transition-colors"
                  >
                    Clear
                  </button>
                )}
                {!isMobile && !showOutputPanel && input.length === 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFocused(false);
                      setHovered(false);
                      inputRef.current?.blur();
                    }}
                    className="apple-focus touch-manipulation cursor-pointer rounded-full px-3 py-1 text-[12px] text-secondary hover:text-primary hover:bg-[var(--hover-bg)] transition-colors"
                  >
                    Done
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Always-mounted textarea + inline Send button when collapsed */}
          <div
            className={`flex ${
              isExpanded ? "flex-col flex-1 min-h-0" : "flex-row items-center gap-2 px-2 py-1.5"
            }`}
          >
            <textarea
              ref={inputRef}
              rows={1}
              aria-label="Describe what you want to create, solve, or understand"
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={handleKeyDown}
              placeholder="Describe what you want to create, solve, or understand…"
              className={`soft-scroll w-full resize-none bg-transparent text-[15px] sm:text-[14.5px] leading-[1.55] text-primary placeholder:text-secondary focus:outline-none touch-manipulation transition-[height,padding] duration-300 ease-out ${
                showOutputPanel
                  ? "flex-1 min-h-[100px] px-5 py-2.5 overflow-y-auto"
                  : isExpanded
                  ? "h-[145px] md:h-[200px] px-5 py-2.5 overflow-y-auto"
                  : "h-[48px] pl-3.5 pr-1 py-3 overflow-hidden"
              }`}
            />

            {!isExpanded && (
              <button
                type="button"
                onClick={() => {
                  if (input.trim()) {
                    onGenerate();
                  } else {
                    inputRef.current?.focus();
                  }
                }}
                aria-label="Open prompt editor"
                className="apple-focus touch-manipulation cursor-pointer flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white active:scale-95 transition-all hover:opacity-90"
                style={{ backgroundColor: "var(--accent-color)" }}
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M8 12.5V3.5M4.25 7.25 8 3.5l3.75 3.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
          </div>

          {/* Bottom action row (visible when expanded) */}
          {isExpanded && (
            <div
              className="flex items-center justify-between gap-2 sm:gap-3 px-4 py-2.5 border-t shrink-0"
              style={{ borderColor: "var(--glass-border-subtle)" }}
            >
              <span className="text-[11.5px] text-tertiary truncate">
                Prompt Studio will structure your idea using RISEN.
              </span>

              <div className="flex items-center gap-2 shrink-0">
                {hasPrompt && !showOutputPanel && (
                  <button
                    type="button"
                    onClick={() => onToggleOutputVisible(true)}
                    className="apple-focus touch-manipulation cursor-pointer rounded-full px-3 py-1.5 text-[12px] font-medium text-accent hover:bg-[var(--hover-bg)] transition-colors"
                  >
                    Show Result
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onGenerate()}
                  disabled={!input.trim() || isGenerating}
                  aria-label="Generate Prompt"
                  className="apple-focus touch-manipulation cursor-pointer inline-flex items-center justify-center gap-1.5 rounded-full h-11 sm:h-9 px-5 sm:px-4 text-[13.5px] sm:text-[13px] font-medium text-white active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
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
          )}
        </section>

        {/* Generated Prompt Floating Panel */}
        {showOutputPanel && (
          <section
            aria-labelledby="generated-prompt-heading"
            className="glass-panel animate-panel-reveal relative z-20 pointer-events-auto w-full lg:w-[56%] lg:flex-1 min-h-[260px] lg:min-h-0 flex flex-col rounded-[22px] sm:rounded-[24px] overflow-hidden"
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
                className="apple-focus touch-manipulation cursor-pointer flex h-9 w-9 sm:h-7 sm:w-7 items-center justify-center rounded-full text-secondary hover:text-primary hover:bg-[var(--hover-bg)] transition-colors"
              >
                <svg className="w-4 h-4 sm:w-3.5 sm:h-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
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
                className="soft-scroll flex-1 min-h-[150px] w-full resize-none bg-transparent px-5 py-3.5 text-[14.5px] sm:text-[14px] leading-[1.65] text-primary focus:outline-none overflow-y-auto touch-manipulation"
              />
            )}

            {hasPrompt && !isGenerating && (
              <div
                role="toolbar"
                aria-label="Prompt actions"
                className="flex flex-wrap items-center justify-between gap-1.5 px-3 sm:px-4 py-2.5 border-t shrink-0"
                style={{ borderColor: "var(--glass-border-subtle)" }}
              >
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="apple-focus touch-manipulation cursor-pointer inline-flex items-center gap-1.5 rounded-full px-3 py-2 sm:py-1 text-[12.5px] font-medium text-primary hover:bg-[var(--hover-bg)] active:scale-95 transition-all"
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
                    className="apple-focus touch-manipulation cursor-pointer inline-flex items-center gap-1.5 rounded-full px-3 sm:px-2.5 py-2 sm:py-1 text-[12.5px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] active:scale-95 transition-all"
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
                    className="apple-focus touch-manipulation cursor-pointer inline-flex items-center gap-1.5 rounded-full px-3 sm:px-2.5 py-2 sm:py-1 text-[12.5px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] active:scale-95 transition-all"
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
                    className="apple-focus touch-manipulation cursor-pointer inline-flex items-center gap-1.5 rounded-full px-3 py-2 sm:py-1 text-[12.5px] font-medium text-accent hover:bg-[var(--hover-bg)] active:scale-95 transition-all"
                  >
                    <span>{justSaved ? "Saved" : "Save"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    aria-label="Download as TXT"
                    className="apple-focus touch-manipulation cursor-pointer inline-flex items-center gap-1.5 rounded-full px-3 sm:px-2.5 py-2 sm:py-1 text-[12.5px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] active:scale-95 transition-all"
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
