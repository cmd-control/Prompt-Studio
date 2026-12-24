"use client";

import { useEffect, useMemo, useState } from "react";
import { HistoryView } from "@/components/HistoryView";
import { SettingsView } from "@/components/SettingsView";
import { Sidebar } from "@/components/Sidebar";
import { StudioWorkspace } from "@/components/StudioWorkspace";
import {
  createSavedPromptRecord,
  DEFAULT_SETTINGS,
  deleteSavedPrompt,
  loadHistory,
  loadSettings,
  renameSavedPrompt,
  saveHistory,
  saveSettings,
  toggleFavoritePrompt,
  upsertSavedPrompt,
} from "@/lib/storage";
import type {
  ApiConfigStatus,
  AppSettings,
  ClarificationAnswer,
  GenerateResponseBody,
  NavSection,
  SavedPrompt,
} from "@/types/prompt";

function getInitials(name?: string): string {
  const cleaned = (name ?? "").trim();
  if (!cleaned) return "YN";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PromptStudioApp() {
  const [activeSection, setActiveSection] = useState<NavSection>("studio");
  const [history, setHistory] = useState<SavedPrompt[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [apiConfig, setApiConfig] = useState<ApiConfigStatus | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Studio workspace state
  const [input, setInput] = useState("");
  const [generatedPrompt, setGeneratedPrompt] = useState("");
  const [clarifications, setClarifications] = useState<ClarificationAnswer[]>([]);
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [outputVisible, setOutputVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      setHistory(loadHistory());
      setSettings(loadSettings());
      setHydrated(true);
    });

    fetch("/api/config")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ApiConfigStatus | null) => {
        if (data) setApiConfig(data);
      })
      .catch(() => {
        setApiConfig({
          configured: false,
          model: "gemini-3.5-flash-lite",
          provider: "Google Gemini",
        });
      });

    return () => cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    const root = document.documentElement;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const useDark =
        settings.theme === "dark" ||
        (settings.theme === "system" && mediaQuery.matches);
      root.classList.toggle("dark", useDark);
    };

    applyTheme();
    mediaQuery.addEventListener("change", applyTheme);
    return () => mediaQuery.removeEventListener("change", applyTheme);
  }, [settings.theme, hydrated]);

  const favoritesCount = useMemo(
    () => history.filter((item) => item.isFavorite).length,
    [history]
  );

  const displayName = (settings.displayName ?? "").trim() || "Your Name";
  const initials = getInitials(settings.displayName);

  const updateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
    if (next.demoMode && errorCode === "API_KEY_MISSING") {
      setError(null);
      setErrorCode(null);
    }
  };

  const updateHistory = (next: SavedPrompt[]) => {
    setHistory(next);
    saveHistory(next);
  };

  const handleGenerate = async (options?: {
    clarifications?: ClarificationAnswer[];
    skipClarifications?: boolean;
    forceGenerate?: boolean;
  }) => {
    const trimmed = input.trim();
    if (!trimmed) return;

    setIsGenerating(true);
    setError(null);
    setErrorCode(null);
    setFallbackNotice(null);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: trimmed,
          clarifications: options?.clarifications,
          skipClarifications: true,
          forceGenerate: true,
          demoMode: settings.demoMode,
        }),
      });

      const data = (await response.json()) as
        | GenerateResponseBody
        | { error?: string; code?: string };

      if (!response.ok) {
        const errData = data as { error?: string; code?: string };
        setError(errData.error || "Failed to generate prompt. Please try again.");
        setErrorCode(errData.code || null);
        return;
      }

      const result = data as GenerateResponseBody;
      if (result.fallbackUsed && result.fallbackReason) {
        setFallbackNotice(`${result.fallbackReason} Using local RISEN fallback.`);
      }

      if (result.status === "generated") {
        setGeneratedPrompt(result.prompt);
        setOutputVisible(true);
        setActiveSavedId(null);
      }
    } catch {
      setError("Network error while generating prompt. Please try again.");
      setErrorCode("NETWORK_ERROR");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClearInput = () => {
    setInput("");
    setClarifications([]);
    setError(null);
    setErrorCode(null);
    setFallbackNotice(null);
    setActiveSavedId(null);
  };

  const handleSave = () => {
    if (!generatedPrompt.trim()) return;
    const existing = activeSavedId
      ? history.find((item) => item.id === activeSavedId)
      : undefined;

    if (existing) {
      const updated = upsertSavedPrompt(history, {
        ...existing,
        originalInput: input,
        generatedPrompt,
        clarifications: clarifications.length ? clarifications : undefined,
      });
      updateHistory(updated);
      return;
    }

    const record = createSavedPromptRecord({
      originalInput: input || "Custom Prompt",
      generatedPrompt,
      clarifications,
    });
    setActiveSavedId(record.id);
    updateHistory(upsertSavedPrompt(history, record));
  };

  const handleOpenPrompt = (item: SavedPrompt) => {
    setInput(item.originalInput);
    setGeneratedPrompt(item.generatedPrompt);
    setClarifications(item.clarifications ?? []);
    setActiveSavedId(item.id);
    setOutputVisible(true);
    setError(null);
    setErrorCode(null);
    setActiveSection("studio");
  };

  const handleToggleFavorite = (id: string) => {
    updateHistory(toggleFavoritePrompt(history, id));
  };

  const handleRenamePrompt = (id: string, title: string) => {
    updateHistory(renameSavedPrompt(history, id, title));
  };

  const handleDeletePrompt = (id: string) => {
    if (activeSavedId === id) {
      setActiveSavedId(null);
    }
    updateHistory(deleteSavedPrompt(history, id));
  };

  const handleClearHistory = () => {
    setActiveSavedId(null);
    updateHistory([]);
  };

  const statusText = settings.demoMode
    ? "Demo Mode"
    : apiConfig === null
    ? "Checking Gemini…"
    : apiConfig.configured
    ? "Gemini connected"
    : "Gemini not configured";

  const statusColor = settings.demoMode
    ? "var(--lavender-mist)"
    : apiConfig?.configured
    ? "var(--success-color)"
    : "var(--label-tertiary)";

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden">
      {/* Layer 1: Full-HD crisp mountain background (zero blur) */}
      <img
        src="/images/mountain-hero.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 z-0 h-full w-full object-cover object-center select-none pointer-events-none"
      />

      {/* Layer 2: Hero typography — wider, larger, always above both boxes */}
      {activeSection === "studio" && (
        <div
          className={`pointer-events-none select-none absolute inset-x-0 z-[2] flex justify-center px-4 md:pl-20 md:pr-8 transition-all duration-300 ${
            outputVisible && (generatedPrompt.trim().length > 0 || isGenerating)
              ? "top-[10.5%] md:top-[11%]"
              : "top-[24%] md:top-[25%]"
          }`}
        >
          <div className="relative inline-block text-center max-w-6xl w-full">
            {/* Back atmospheric echo layer — pale blue-white, soft blur, downward offset */}
            <span
              aria-hidden="true"
              className={`font-display block font-semibold tracking-[0.015em] leading-[1.03] origin-center scale-x-[1.05] transition-all duration-300 ${
                outputVisible && (generatedPrompt.trim().length > 0 || isGenerating)
                  ? "text-[clamp(1.85rem,3.9vw,3.45rem)]"
                  : "text-[clamp(2.5rem,6.8vw,6rem)]"
              }`}
              style={{
                color: "rgba(222, 232, 250, 0.62)",
                filter: "blur(16px)",
                transform: "translateY(10px) scaleX(1.05)",
              }}
            >
              Your Personal AI
              <br />
              Prompt Engineer
            </span>

            {/* Mid frosted-blur layer — dreamy blurry font edge like reference */}
            <span
              aria-hidden="true"
              className={`font-display absolute inset-0 font-semibold tracking-[0.015em] leading-[1.03] origin-center scale-x-[1.05] transition-all duration-300 ${
                outputVisible && (generatedPrompt.trim().length > 0 || isGenerating)
                  ? "text-[clamp(1.85rem,3.9vw,3.45rem)]"
                  : "text-[clamp(2.5rem,6.8vw,6rem)]"
              }`}
              style={{
                color: "rgba(255, 255, 255, 0.56)",
                filter: "blur(2.8px)",
              }}
            >
              Your Personal AI
              <br />
              Prompt Engineer
            </span>

            {/* Front translucent soft-focus readable layer */}
            <h1
              className={`font-display absolute inset-0 font-semibold tracking-[0.015em] leading-[1.03] origin-center scale-x-[1.05] transition-all duration-300 ${
                outputVisible && (generatedPrompt.trim().length > 0 || isGenerating)
                  ? "text-[clamp(1.85rem,3.9vw,3.45rem)]"
                  : "text-[clamp(2.5rem,6.8vw,6rem)]"
              }`}
              style={{
                color: "rgba(252, 250, 248, 0.92)",
                filter: "blur(0.45px)",
                textShadow: "0 2px 24px rgba(38, 48, 72, 0.24)",
              }}
            >
              Your Personal AI
              <br />
              Prompt Engineer
            </h1>
          </div>
        </div>
      )}

      {/* Layer 3: Crisp mountain peak foreground cutout (overlaps IN FRONT of lower hero text) */}
      {activeSection === "studio" && (
        <img
          src="/images/mountain-peak-cutout.png"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 z-[3] h-full w-full object-cover object-center select-none pointer-events-none"
        />
      )}

      {/* Layer 4: Minimal atmospheric scrim so image stays crisp & unblurred */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[4] pointer-events-none transition-opacity duration-300"
        style={{ background: "var(--hero-scrim)" }}
      />

      {/* Floating top bar */}
      <header className="animate-bar-entrance fixed top-4 left-4 right-4 z-30 flex justify-center pointer-events-none">
        <div className="glass-bar pointer-events-auto w-full max-w-5xl rounded-full px-3 sm:px-4 h-12 flex items-center justify-between gap-3">
          {/* Left: Personal workspace identity */}
          <button
            type="button"
            onClick={() => setActiveSection("settings")}
            className="apple-focus flex items-center gap-2.5 rounded-full pr-2 py-0.5 text-left hover:opacity-85 transition-opacity min-w-0"
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11.5px] font-semibold tracking-tight"
              style={{
                backgroundColor: "var(--nav-active-bg)",
                color: "var(--nav-active-fg)",
              }}
              aria-hidden="true"
            >
              {initials}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-[12.5px] font-semibold text-primary truncate">
                {displayName}
              </span>
              <span className="hidden sm:block text-[11px] text-secondary truncate">
                Personal Prompt Workspace
              </span>
            </span>
          </button>

          {/* Right: Private workspace, RISEN enabled, Gemini status */}
          <div className="flex items-center gap-3 text-[11.5px] shrink-0">
            <span className="hidden md:inline text-secondary">
              Private workspace
            </span>
            <span
              className="hidden md:inline h-3 w-px"
              style={{ backgroundColor: "var(--glass-border-subtle)" }}
              aria-hidden="true"
            />
            <span className="hidden sm:inline text-secondary">
              RISEN enabled
            </span>
            <span
              className="hidden sm:inline h-3 w-px"
              style={{ backgroundColor: "var(--glass-border-subtle)" }}
              aria-hidden="true"
            />
            <span className="inline-flex items-center gap-1.5 font-medium text-primary">
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: statusColor }}
                aria-hidden="true"
              />
              <span>{statusText}</span>
            </span>
          </div>
        </div>
      </header>

      {/* Four separate floating circular navigation buttons */}
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        historyCount={history.length}
        favoritesCount={favoritesCount}
      />

      {/* Active view inside locked 100dvh viewport */}
      <main className="relative z-10 h-full w-full overflow-hidden">
        {activeSection === "studio" && (
          <StudioWorkspace
            input={input}
            onInputChange={(val) => {
              setInput(val);
            }}
            generatedPrompt={generatedPrompt}
            onGeneratedPromptChange={setGeneratedPrompt}
            clarifications={clarifications}
            isGenerating={isGenerating}
            error={error}
            errorCode={errorCode}
            fallbackNotice={fallbackNotice}
            apiConfig={apiConfig}
            demoMode={settings.demoMode}
            isSaved={activeSavedId !== null}
            outputVisible={outputVisible}
            onToggleOutputVisible={setOutputVisible}
            onGenerate={handleGenerate}
            onClearInput={handleClearInput}
            onSave={handleSave}
            onEnableDemoMode={() =>
              updateSettings({ ...settings, demoMode: true })
            }
            onOpenSettings={() => setActiveSection("settings")}
          />
        )}

        {activeSection === "history" && (
          <HistoryView
            items={history}
            onOpenPrompt={handleOpenPrompt}
            onToggleFavorite={handleToggleFavorite}
            onRenamePrompt={handleRenamePrompt}
            onDeletePrompt={handleDeletePrompt}
          />
        )}

        {activeSection === "favorites" && (
          <HistoryView
            items={history}
            favoritesOnly
            onOpenPrompt={handleOpenPrompt}
            onToggleFavorite={handleToggleFavorite}
            onRenamePrompt={handleRenamePrompt}
            onDeletePrompt={handleDeletePrompt}
          />
        )}

        {activeSection === "settings" && (
          <SettingsView
            settings={settings}
            onUpdateSettings={updateSettings}
            apiConfig={apiConfig}
            historyCount={history.length}
            onClearHistory={handleClearHistory}
          />
        )}
      </main>
    </div>
  );
}
