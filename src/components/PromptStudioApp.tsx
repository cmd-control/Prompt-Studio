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

  // Hydrate local storage and fetch server AI config status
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
        setApiConfig({ configured: false, model: "gpt-4o-mini", provider: "OpenAI-compatible" });
      });

    return () => cancelAnimationFrame(frameId);
  }, []);

  // Apply light/dark theme to <html>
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
    <div className="min-h-screen flex flex-col md:flex-row bg-canvas text-primary">
      <Sidebar
        activeSection={activeSection}
        onSelect={setActiveSection}
        historyCount={history.length}
        favoritesCount={favoritesCount}
      />

      <main className="flex-1 min-w-0 px-4 py-6 sm:px-8 md:py-8 lg:px-10">
        <div className="mx-auto max-w-6xl">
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
  );
}
