"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HistoryView } from "@/components/HistoryView";
import { SettingsView } from "@/components/SettingsView";
import { Sidebar } from "@/components/Sidebar";
import { StudioWorkspace } from "@/components/StudioWorkspace";
import {
  createSavedPromptRecord,
  DEFAULT_SETTINGS,
  deleteSavedPrompt,
  HISTORY_STORAGE_KEY,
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
  if (!cleaned) return "A";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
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

  const [dataError, setDataError] = useState<string | null>(null);
  const [cloudSyncEnabled, setCloudSyncEnabled] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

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

    // Load cloud prompts and settings from Supabase (no login screen required)
    Promise.all([fetch("/api/prompts"), fetch("/api/settings")])
      .then(async ([promptsRes, settingsRes]) => {
        if (promptsRes.ok && settingsRes.ok) {
          const pData = (await promptsRes.json()) as { prompts?: SavedPrompt[] };
          const sData = (await settingsRes.json()) as { settings?: AppSettings };
          if (Array.isArray(pData.prompts)) {
            setHistory(pData.prompts);
          }
          if (sData.settings) {
            setSettings(sData.settings);
          }
          setCloudSyncEnabled(true);
          setDataError(null);
          return;
        }
        if (promptsRes.status === 503 || settingsRes.status === 503) {
          const errJson = (await promptsRes.json().catch(() => ({}))) as { error?: string };
          setDataError(
            errJson.error ||
              "Add SUPABASE_SERVICE_ROLE_KEY to .env.local to sync with Supabase tables without login."
          );
          setCloudSyncEnabled(false);
        }
      })
      .catch(() => {
        setCloudSyncEnabled(false);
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

  const displayName = (settings.displayName ?? "").trim() || "Ayush";
  const initials = getInitials(displayName);

  const updateSettings = (next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
    if (next.demoMode && errorCode === "API_KEY_MISSING") {
      setError(null);
      setErrorCode(null);
    }
    if (cloudSyncEnabled) {
      fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      })
        .then(async (res) => {
          if (!res.ok) {
            const err = (await res.json().catch(() => ({}))) as { error?: string };
            setDataError(err.error || "Unable to save settings to Supabase.");
          }
        })
        .catch(() => setDataError("Unable to reach Supabase to save settings."));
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

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsGenerating(true);
    setError(null);
    setErrorCode(null);
    setFallbackNotice(null);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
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
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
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

  const handleSave = async () => {
    if (!generatedPrompt.trim()) return;

    if (cloudSyncEnabled) {
      try {
        if (activeSavedId) {
          const res = await fetch(`/api/prompts/${activeSavedId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              originalInput: input || "Custom Prompt",
              generatedPrompt,
              clarifications: clarifications.length ? clarifications : undefined,
            }),
          });
          if (!res.ok) throw new Error("Unable to update prompt in Supabase.");
          const data = (await res.json()) as { prompt: SavedPrompt };
          setHistory((prev) =>
            prev.map((item) => (item.id === data.prompt.id ? data.prompt : item))
          );
          return;
        }

        const res = await fetch("/api/prompts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            originalInput: input || "Custom Prompt",
            generatedPrompt,
            clarifications: clarifications.length ? clarifications : undefined,
          }),
        });
        if (!res.ok) throw new Error("Unable to save prompt to Supabase.");
        const data = (await res.json()) as { prompt: SavedPrompt };
        setActiveSavedId(data.prompt.id);
        setHistory((prev) => [data.prompt, ...prev]);
        return;
      } catch (err) {
        setDataError(err instanceof Error ? err.message : "Unable to save prompt.");
        return;
      }
    }

    const existing = activeSavedId
      ? history.find((item) => item.id === activeSavedId)
      : undefined;

    if (existing) {
      const updated = upsertSavedPrompt(history, {
        ...existing,
        originalInput: input || "Custom Prompt",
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

  const handleToggleFavorite = async (id: string) => {
    const target = history.find((item) => item.id === id);
    if (!target) return;
    const nextFavorite = !target.isFavorite;
    const optimistic = toggleFavoritePrompt(history, id);
    updateHistory(optimistic);

    if (cloudSyncEnabled) {
      try {
        const res = await fetch(`/api/prompts/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isFavorite: nextFavorite }),
        });
        if (!res.ok) throw new Error("Unable to update favorite status.");
        const data = (await res.json()) as { prompt: SavedPrompt };
        setHistory((prev) =>
          prev.map((item) => (item.id === data.prompt.id ? data.prompt : item))
        );
      } catch (err) {
        setHistory(history);
        setDataError(err instanceof Error ? err.message : "Unable to update favorite.");
      }
    }
  };

  const handleRenamePrompt = async (id: string, title: string) => {
    if (!title.trim()) return;
    if (cloudSyncEnabled) {
      try {
        const res = await fetch(`/api/prompts/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title }),
        });
        if (!res.ok) throw new Error("Unable to rename prompt.");
        const data = (await res.json()) as { prompt: SavedPrompt };
        setHistory((prev) =>
          prev.map((item) => (item.id === data.prompt.id ? data.prompt : item))
        );
      } catch (err) {
        setDataError(err instanceof Error ? err.message : "Unable to rename prompt.");
      }
      return;
    }
    updateHistory(renameSavedPrompt(history, id, title));
  };

  const handleDeletePrompt = async (id: string) => {
    if (cloudSyncEnabled) {
      try {
        const res = await fetch(`/api/prompts/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Unable to delete prompt.");
        if (activeSavedId === id) setActiveSavedId(null);
        setHistory((prev) => prev.filter((item) => item.id !== id));
      } catch (err) {
        setDataError(err instanceof Error ? err.message : "Unable to delete prompt.");
      }
      return;
    }
    if (activeSavedId === id) {
      setActiveSavedId(null);
    }
    updateHistory(deleteSavedPrompt(history, id));
  };

  const handleClearHistory = async () => {
    if (cloudSyncEnabled) {
      try {
        const res = await fetch("/api/prompts", { method: "DELETE" });
        if (!res.ok) throw new Error("Unable to clear saved prompts.");
      } catch (err) {
        setDataError(err instanceof Error ? err.message : "Unable to clear history.");
        return;
      }
    }
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    setActiveSavedId(null);
    setHistory([]);
  };

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden">
      {/* Layer 1: Full-HD crisp mountain background (zero blur) */}
      <img
        src="/images/mountain-hero.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 z-0 h-full w-full object-cover object-center select-none pointer-events-none"
      />

      {/* Layer 2: Hero typography — stacked & stretched to prompt box on mobile, wide 2-line on laptop */}
      {activeSection === "studio" && (
        <div
          className={`select-none absolute inset-x-0 z-[2] flex justify-center px-3 sm:px-6 md:pl-20 md:pr-8 transition-all duration-300 ${
            outputVisible && (generatedPrompt.trim().length > 0 || isGenerating)
              ? "top-[9%] sm:top-[10.5%] md:top-[11%]"
              : "top-[12%] sm:top-[18%] md:top-[24%]"
          }`}
        >
          <div className="hero-interactive-mobile relative inline-block text-center max-w-7xl w-full pointer-events-auto md:pointer-events-none active:scale-[1.03] transition-transform duration-200">
            <span
              aria-hidden="true"
              className={`font-display block font-extrabold md:font-semibold tracking-[0.035em] md:tracking-[0.028em] origin-center translate-y-2 transition-all duration-300 blur-[12px] md:blur-[15px] ${
                outputVisible && (generatedPrompt.trim().length > 0 || isGenerating)
                  ? "leading-[1.12] md:leading-[1.03] scale-x-[1.12] scale-y-[1.1] md:scale-x-[1.1] md:scale-y-100 text-[clamp(1.55rem,6.4vw,2.45rem)] md:text-[clamp(1.9rem,4vw,3.55rem)]"
                  : "leading-[1.06] md:leading-[1.03] scale-x-[1.18] scale-y-[1.22] md:scale-x-[1.1] md:scale-y-100 text-[clamp(2.35rem,11vw,3.9rem)] md:text-[clamp(2.65rem,7vw,6.25rem)]"
              }`}
              style={{
                color: "rgba(218, 232, 255, 0.68)",
              }}
            >
              <span className="md:hidden">
                {outputVisible && (generatedPrompt.trim().length > 0 || isGenerating) ? (
                  <>
                    Your Personal AI
                    <br />
                    Prompt Engineer
                  </>
                ) : (
                  <>
                    Your
                    <br />
                    Personal AI
                    <br />
                    Prompt
                    <br />
                    Engineer
                  </>
                )}
              </span>
              <span className="hidden md:inline">
                Your Personal AI
                <br />
                Prompt Engineer
              </span>
            </span>

            <span
              aria-hidden="true"
              className={`hidden md:block font-display absolute inset-0 font-semibold tracking-[0.028em] leading-[1.03] origin-center scale-x-[1.1] transition-all duration-300 blur-[2.6px] ${
                outputVisible && (generatedPrompt.trim().length > 0 || isGenerating)
                  ? "text-[clamp(1.9rem,4vw,3.55rem)]"
                  : "text-[clamp(2.65rem,7vw,6.25rem)]"
              }`}
              style={{
                color: "rgba(255, 255, 255, 0.56)",
              }}
            >
              Your Personal AI
              <br />
              Prompt Engineer
            </span>

            <h1
              className={`hero-glass-text-mobile font-display absolute inset-0 font-extrabold md:font-semibold tracking-[0.035em] md:tracking-[0.028em] origin-center transition-all duration-300 blur-none md:blur-[0.45px] ${
                outputVisible && (generatedPrompt.trim().length > 0 || isGenerating)
                  ? "leading-[1.12] md:leading-[1.03] scale-x-[1.12] scale-y-[1.1] md:scale-x-[1.1] md:scale-y-100 text-[clamp(1.55rem,6.4vw,2.45rem)] md:text-[clamp(1.9rem,4vw,3.55rem)]"
                  : "leading-[1.06] md:leading-[1.03] scale-x-[1.18] scale-y-[1.22] md:scale-x-[1.1] md:scale-y-100 text-[clamp(2.35rem,11vw,3.9rem)] md:text-[clamp(2.65rem,7vw,6.25rem)]"
              }`}
              style={{
                color: "rgba(255, 254, 252, 0.98)",
                textShadow: "0 3px 24px rgba(10, 18, 36, 0.45)",
              }}
            >
              <span className="md:hidden">
                {outputVisible && (generatedPrompt.trim().length > 0 || isGenerating) ? (
                  <>
                    Your Personal AI
                    <br />
                    Prompt Engineer
                  </>
                ) : (
                  <>
                    Your
                    <br />
                    Personal AI
                    <br />
                    Prompt
                    <br />
                    Engineer
                  </>
                )}
              </span>
              <span className="hidden md:inline">
                Your Personal AI
                <br />
                Prompt Engineer
              </span>
            </h1>
          </div>
        </div>
      )}

      {/* Layer 3: Crisp mountain peak foreground cutout */}
      {activeSection === "studio" && (
        <img
          src="/images/mountain-peak-cutout.webp"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 z-[3] h-full w-full object-cover object-center select-none pointer-events-none"
        />
      )}

      {/* Layer 4: Minimal atmospheric scrim */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[4] pointer-events-none transition-opacity duration-300"
        style={{ background: "var(--hero-scrim)" }}
      />

      {/* Separate floating top pills */}
      <header className="animate-bar-entrance fixed top-3 sm:top-4 left-3 right-3 sm:left-4 sm:right-4 z-30 flex justify-center pointer-events-none">
        <div className="w-full max-w-5xl flex items-center justify-between gap-2 sm:gap-3">
          {/* Left floating pill: Ayush / Personal Prompt Workspace */}
          <button
            type="button"
            onClick={() => setActiveSection("settings")}
            className="glass-bar apple-focus pointer-events-auto inline-flex items-center gap-2 sm:gap-2.5 rounded-full pl-1.5 pr-3 sm:pl-2 sm:pr-4 h-10 sm:h-11 text-left hover:opacity-90 transition-opacity min-w-0"
          >
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] sm:text-[11.5px] font-semibold tracking-tight"
              style={{
                backgroundColor: "var(--nav-active-bg)",
                color: "var(--nav-active-fg)",
              }}
              aria-hidden="true"
            >
              {initials}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-[12px] sm:text-[12.5px] font-semibold text-primary truncate">
                {displayName}
              </span>
              <span className="hidden sm:block text-[11px] text-secondary truncate">
                Personal Prompt Workspace
              </span>
            </span>
          </button>

          {/* Right separate floating pills */}
          <div className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 text-[11px] sm:text-[11.5px] font-medium text-primary shrink-0">
            <span className="glass-bar hidden sm:inline-flex items-center rounded-full px-3.5 h-9 text-secondary">
              Private workspace
            </span>
            <span className="glass-bar inline-flex items-center rounded-full px-3 sm:px-3.5 h-8 sm:h-9 text-secondary">
              RISEN enabled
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

      {/* Active view */}
      <main className="relative z-10 h-full w-full overflow-hidden">
        {dataError && (
          <div
            role="status"
            className="glass-bar fixed top-16 md:top-auto md:bottom-5 inset-x-0 mx-auto w-fit z-40 rounded-full px-4 py-1.5 flex items-center gap-3 text-[12px] font-medium text-primary max-w-[calc(100%-2rem)]"
          >
            <span className="truncate">{dataError}</span>
            <button
              type="button"
              onClick={() => setDataError(null)}
              aria-label="Dismiss notice"
              className="text-secondary hover:text-primary shrink-0"
            >
              ×
            </button>
          </div>
        )}
        {activeSection === "studio" && (
          <StudioWorkspace
            input={input}
            onInputChange={(val) => setInput(val)}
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
