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

const VIEW_TITLES: Record<NavSection, string> = {
  studio: "Prompt Studio",
  history: "History",
  favorites: "Favorites",
  settings: "Settings",
};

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
  const [pendingQuestions, setPendingQuestions] = useState<string[]>([]);
  const [activeSavedId, setActiveSavedId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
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
        setApiConfig({ configured: false, model: "gemini-3.5-flash-lite", provider: "Google Gemini" });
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
          skipClarifications: options?.skipClarifications,
          forceGenerate: options?.forceGenerate,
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

      if (result.status === "needs_clarification") {
        setPendingQuestions(result.questions);
        return;
      }

      setPendingQuestions([]);
      setGeneratedPrompt(result.prompt);
      setActiveSavedId(null);
    } catch {
      setError("Network error while generating prompt. Please try again.");
      setErrorCode("NETWORK_ERROR");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClearInput = () => {
    setInput("");
    setPendingQuestions([]);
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
    setPendingQuestions([]);
    setActiveSavedId(item.id);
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

  return (
    <div className="min-h-screen md:h-screen md:overflow-hidden flex flex-col md:flex-row bg-canvas text-primary">
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        historyCount={history.length}
        favoritesCount={favoritesCount}
      />

      <div className="flex-1 min-w-0 flex flex-col md:h-full">
        {/* Compact macOS-style top toolbar (56px) */}
        <header
          className="hidden md:flex h-14 shrink-0 items-center justify-between px-8 border-b bg-canvas"
          style={{ borderColor: "var(--hairline-separator)" }}
        >
          <div className="text-[15px] font-semibold tracking-tight text-primary">
            {VIEW_TITLES[activeSection]}
          </div>

          <div className="flex items-center gap-3">
            {settings.demoMode && (
              <span className="text-[12.5px] text-secondary">
                Demo Mode
              </span>
            )}
            {activeSection !== "settings" && (
              <button
                type="button"
                onClick={() => setActiveSection("settings")}
                className="apple-focus rounded-md px-2.5 py-1 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] transition-colors duration-150"
              >
                Settings
              </button>
            )}
          </div>
        </header>

        {/* Scrollable centered content column (max 1100px) */}
        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
          <div className="mx-auto w-full max-w-[1100px]">
            {activeSection === "studio" && (
              <StudioWorkspace
                input={input}
                onInputChange={(val) => {
                  setInput(val);
                  if (pendingQuestions.length > 0) setPendingQuestions([]);
                }}
                generatedPrompt={generatedPrompt}
                onGeneratedPromptChange={setGeneratedPrompt}
                clarifications={clarifications}
                onClarificationsChange={setClarifications}
                pendingQuestions={pendingQuestions}
                isGenerating={isGenerating}
                error={error}
                errorCode={errorCode}
                fallbackNotice={fallbackNotice}
                apiConfig={apiConfig}
                demoMode={settings.demoMode}
                isSaved={activeSavedId !== null}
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
          </div>
        </main>
      </div>
    </div>
  );
}
