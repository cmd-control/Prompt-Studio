"use client";

import type { User } from "@supabase/supabase-js";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AuthGate } from "@/components/AuthGate";
import { HistoryView } from "@/components/HistoryView";
import { LocalImportBanner } from "@/components/LocalImportBanner";
import { SettingsView } from "@/components/SettingsView";
import { Sidebar } from "@/components/Sidebar";
import { StudioWorkspace } from "@/components/StudioWorkspace";
import {
  DEFAULT_SETTINGS,
  HISTORY_STORAGE_KEY,
  loadHistory,
} from "@/lib/storage";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  getMissingSupabaseEnvVars,
  isSupabaseConfigured,
} from "@/lib/supabase/env";
import {
  createUserPrompt,
  deleteAllUserPrompts,
  deleteUserPrompt,
  fetchUserSettings,
  importLocalPromptsToSupabase,
  listUserPrompts,
  renameUserPrompt,
  toggleUserPromptFavorite,
  updateUserPrompt,
  upsertUserSettings,
} from "@/lib/supabase/prompts";
import type {
  ApiConfigStatus,
  AppSettings,
  ClarificationAnswer,
  GenerateResponseBody,
  NavSection,
  SavedPrompt,
} from "@/types/prompt";

function getInitials(name?: string, email?: string | null): string {
  const cleaned = (name ?? "").trim();
  if (cleaned) {
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  if (email) {
    return email.slice(0, 2).toUpperCase();
  }
  return "YN";
}

export function PromptStudioApp() {
  const supabaseConfigured = isSupabaseConfigured();
  const missingSupabaseEnv = useMemo(
    () => (supabaseConfigured ? [] : getMissingSupabaseEnvVars()),
    [supabaseConfigured]
  );

  const [authLoading, setAuthLoading] = useState(supabaseConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<NavSection>("studio");
  const [history, setHistory] = useState<SavedPrompt[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [apiConfig, setApiConfig] = useState<ApiConfigStatus | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

  // One-time localStorage import state
  const [localPromptsToImport, setLocalPromptsToImport] = useState<SavedPrompt[]>([]);
  const [importDismissed, setImportDismissed] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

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

  const sessionVersionRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const resetUserWorkspaceState = useCallback(() => {
    sessionVersionRef.current += 1;
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setHistory([]);
    setSettings(DEFAULT_SETTINGS);
    setInput("");
    setGeneratedPrompt("");
    setClarifications([]);
    setActiveSavedId(null);
    setOutputVisible(false);
    setError(null);
    setErrorCode(null);
    setDataError(null);
    setFallbackNotice(null);
    setLocalPromptsToImport([]);
    setImportDismissed(false);
    setImportError(null);
    setActiveSection("studio");
  }, []);

  // Load server AI config status & check URL auth error
  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      const urlAuthError = params.get("auth_error");
      if (urlAuthError === "link_expired_or_invalid") {
        setAuthError("The sign-in link is invalid or has expired. Please try again.");
        window.history.replaceState({}, "", window.location.pathname);
      } else if (urlAuthError === "supabase_not_configured") {
        setAuthError("Supabase is not configured on the server.");
        window.history.replaceState({}, "", window.location.pathname);
      }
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
          supabaseConfigured,
          missingSupabaseEnv,
        });
      });

    return () => cancelAnimationFrame(frameId);
  }, [supabaseConfigured, missingSupabaseEnv]);

  // Load signed-in user's prompts and settings from Supabase
  const loadCloudData = useCallback(
    async (signedInUser: User) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) return;

      const version = ++sessionVersionRef.current;
      setDataError(null);

      try {
        const [prompts, cloudSettings] = await Promise.all([
          listUserPrompts(supabase),
          fetchUserSettings(supabase, signedInUser.id),
        ]);

        if (sessionVersionRef.current !== version) return;

        setHistory(prompts);
        setSettings(cloudSettings ?? DEFAULT_SETTINGS);

        // Detect existing browser localStorage prompts for optional one-time import
        const localItems = loadHistory();
        if (localItems.length > 0) {
          setLocalPromptsToImport(localItems);
          setImportDismissed(false);
        }
      } catch (err) {
        if (sessionVersionRef.current !== version) return;
        setDataError(
          err instanceof Error
            ? err.message
            : "Unable to load your cloud workspace data."
        );
      }
    },
    []
  );

  // Initialize and subscribe to Supabase Auth state
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      const frameId = requestAnimationFrame(() => setAuthLoading(false));
      return () => cancelAnimationFrame(frameId);
    }

    let active = true;

    supabase.auth
      .getUser()
      .then(({ data, error: getUserError }) => {
        if (!active) return;
        if (getUserError || !data.user) {
          setUser(null);
          setAuthLoading(false);
          return;
        }
        setUser(data.user);
        setAuthLoading(false);
        void loadCloudData(data.user);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;

      setUser((prev) => {
        if (prev?.id && prev.id !== nextUser?.id) {
          resetUserWorkspaceState();
        }
        return nextUser;
      });

      if (nextUser) {
        setAuthError(null);
        void loadCloudData(nextUser);
      } else {
        resetUserWorkspaceState();
      }
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadCloudData, resetUserWorkspaceState]);

  // Apply light/dark theme to <html>
  useEffect(() => {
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
  }, [settings.theme]);

  const favoritesCount = useMemo(
    () => history.filter((item) => item.isFavorite).length,
    [history]
  );

  const displayName = (settings.displayName ?? "").trim() || "Your Name";
  const initials = getInitials(settings.displayName, user?.email);

  const updateSettings = async (next: AppSettings) => {
    setSettings(next);
    if (next.demoMode && errorCode === "API_KEY_MISSING") {
      setError(null);
      setErrorCode(null);
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;

    const version = sessionVersionRef.current;
    try {
      const saved = await upsertUserSettings(supabase, user.id, next);
      if (sessionVersionRef.current === version) {
        setSettings(saved);
      }
    } catch (err) {
      if (sessionVersionRef.current === version) {
        setDataError(
          err instanceof Error ? err.message : "Unable to save settings."
        );
      }
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    resetUserWorkspaceState();
    setUser(null);
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

  const handleConfirmImport = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user || localPromptsToImport.length === 0) return;

    const version = sessionVersionRef.current;
    setIsImporting(true);
    setImportError(null);

    try {
      await importLocalPromptsToSupabase(supabase, user.id, localPromptsToImport);
      const refreshed = await listUserPrompts(supabase);
      if (sessionVersionRef.current !== version) return;

      // Clear localStorage ONLY after Supabase confirms success
      window.localStorage.removeItem(HISTORY_STORAGE_KEY);
      setHistory(refreshed);
      setLocalPromptsToImport([]);
      setImportDismissed(false);
    } catch (err) {
      if (sessionVersionRef.current !== version) return;
      setImportError(
        err instanceof Error
          ? err.message
          : "Import failed. Please try again."
      );
    } finally {
      if (sessionVersionRef.current === version) {
        setIsImporting(false);
      }
    }
  };

  const handleGenerate = async (options?: {
    clarifications?: ClarificationAnswer[];
    skipClarifications?: boolean;
    forceGenerate?: boolean;
  }) => {
    const trimmed = input.trim();
    if (!trimmed || !user) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const version = sessionVersionRef.current;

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

      if (sessionVersionRef.current !== version) return;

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
      if (sessionVersionRef.current !== version) return;
      setError("Network error while generating prompt. Please try again.");
      setErrorCode("NETWORK_ERROR");
    } finally {
      if (sessionVersionRef.current === version) {
        setIsGenerating(false);
      }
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
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user || !generatedPrompt.trim()) return;

    const version = sessionVersionRef.current;
    setDataError(null);

    try {
      if (activeSavedId) {
        const updated = await updateUserPrompt(supabase, {
          id: activeSavedId,
          originalInput: input || "Custom Prompt",
          generatedPrompt,
          clarifications: clarifications.length ? clarifications : undefined,
        });
        if (sessionVersionRef.current !== version) return;
        setHistory((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
        return;
      }

      const created = await createUserPrompt(supabase, {
        userId: user.id,
        originalInput: input || "Custom Prompt",
        generatedPrompt,
        clarifications,
      });
      if (sessionVersionRef.current !== version) return;
      setActiveSavedId(created.id);
      setHistory((prev) => [created, ...prev]);
    } catch (err) {
      if (sessionVersionRef.current !== version) return;
      setDataError(err instanceof Error ? err.message : "Unable to save prompt.");
    }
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
    const supabase = getSupabaseBrowserClient();
    const target = history.find((item) => item.id === id);
    if (!supabase || !user || !target) return;

    const nextFavorite = !target.isFavorite;
    const version = sessionVersionRef.current;
    setHistory((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, isFavorite: nextFavorite } : item
      )
    );

    try {
      const updated = await toggleUserPromptFavorite(supabase, id, nextFavorite);
      if (sessionVersionRef.current !== version) return;
      setHistory((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      if (sessionVersionRef.current !== version) return;
      setHistory((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, isFavorite: target.isFavorite } : item
        )
      );
      setDataError(
        err instanceof Error ? err.message : "Unable to update favorite status."
      );
    }
  };

  const handleRenamePrompt = async (id: string, title: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user || !title.trim()) return;

    const version = sessionVersionRef.current;
    try {
      const updated = await renameUserPrompt(supabase, id, title);
      if (sessionVersionRef.current !== version) return;
      setHistory((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (err) {
      if (sessionVersionRef.current !== version) return;
      setDataError(
        err instanceof Error ? err.message : "Unable to rename prompt."
      );
    }
  };

  const handleDeletePrompt = async (id: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;

    const version = sessionVersionRef.current;
    try {
      await deleteUserPrompt(supabase, id);
      if (sessionVersionRef.current !== version) return;
      if (activeSavedId === id) {
        setActiveSavedId(null);
      }
      setHistory((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      if (sessionVersionRef.current !== version) return;
      setDataError(
        err instanceof Error ? err.message : "Unable to delete prompt."
      );
    }
  };

  const handleClearHistory = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !user) return;

    const version = sessionVersionRef.current;
    try {
      await deleteAllUserPrompts(supabase, user.id);
      if (sessionVersionRef.current !== version) return;
      window.localStorage.removeItem(HISTORY_STORAGE_KEY);
      setLocalPromptsToImport([]);
      setImportDismissed(false);
      setActiveSavedId(null);
      setHistory([]);
    } catch (err) {
      if (sessionVersionRef.current !== version) return;
      setDataError(
        err instanceof Error ? err.message : "Unable to clear saved prompts."
      );
    }
  };

  const statusText = !supabaseConfigured
    ? "Supabase not configured"
    : settings.demoMode
    ? "Demo Mode"
    : apiConfig === null
    ? "Checking Gemini…"
    : apiConfig.configured
    ? "Gemini connected"
    : "Gemini not configured";

  const statusColor = !supabaseConfigured
    ? "var(--label-tertiary)"
    : settings.demoMode
    ? "var(--lavender-mist)"
    : apiConfig?.configured
    ? "var(--success-color)"
    : "var(--label-tertiary)";

  const showProtectedApp = supabaseConfigured && !authLoading && user !== null;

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
      {showProtectedApp && activeSection === "studio" && (
        <div
          className={`pointer-events-none select-none absolute inset-x-0 z-[2] flex justify-center px-4 md:pl-20 md:pr-8 transition-all duration-300 ${
            outputVisible && (generatedPrompt.trim().length > 0 || isGenerating)
              ? "top-[10.5%] md:top-[11%]"
              : "top-[24%] md:top-[25%]"
          }`}
        >
          <div className="relative inline-block text-center max-w-6xl w-full">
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

      {/* Layer 3: Crisp mountain peak foreground cutout */}
      {showProtectedApp && activeSection === "studio" && (
        <img
          src="/images/mountain-peak-cutout.png"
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

      {/* Floating top bar */}
      <header className="animate-bar-entrance fixed top-4 left-4 right-4 z-30 flex justify-center pointer-events-none">
        <div className="glass-bar pointer-events-auto w-full max-w-5xl rounded-full px-3 sm:px-4 h-12 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (showProtectedApp) setActiveSection("settings");
            }}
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

      {/* Four separate floating circular navigation buttons (signed-in only) */}
      {showProtectedApp && (
        <Sidebar
          activeSection={activeSection}
          onSelect={setActiveSection}
          historyCount={history.length}
          favoritesCount={favoritesCount}
        />
      )}

      {/* Active view */}
      <main className="relative z-10 h-full w-full overflow-hidden">
        {!supabaseConfigured ? (
          <AuthGate
            supabaseConfigured={false}
            missingEnvVars={missingSupabaseEnv}
            initialAuthError={authError}
          />
        ) : authLoading ? (
          <div className="h-full w-full flex items-center justify-center">
            <div className="glass-panel rounded-full px-5 py-2.5 flex items-center gap-2.5 text-[13px] font-medium text-primary">
              <span
                className="w-3.5 h-3.5 rounded-full border-2 border-t-transparent animate-spin"
                style={{ borderColor: "var(--accent-color)", borderTopColor: "transparent" }}
                aria-hidden="true"
              />
              <span>Checking session…</span>
            </div>
          </div>
        ) : !user ? (
          <AuthGate
            supabaseConfigured={true}
            missingEnvVars={[]}
            initialAuthError={authError}
          />
        ) : (
          <>
            {dataError && (
              <div
                role="alert"
                className="glass-bar fixed top-20 left-1/2 -translate-x-1/2 z-40 rounded-full px-4 py-1.5 flex items-center gap-3 text-[12.5px] font-medium max-w-[calc(100%-2rem)]"
                style={{
                  borderColor: "var(--destructive-color)",
                  color: "var(--destructive-color)",
                }}
              >
                <span className="truncate">{dataError}</span>
                <button
                  type="button"
                  onClick={() => setDataError(null)}
                  aria-label="Dismiss error"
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
                onSave={() => void handleSave()}
                onEnableDemoMode={() =>
                  void updateSettings({ ...settings, demoMode: true })
                }
                onOpenSettings={() => setActiveSection("settings")}
              />
            )}

            {activeSection === "history" && (
              <HistoryView
                items={history}
                onOpenPrompt={handleOpenPrompt}
                onToggleFavorite={(id) => void handleToggleFavorite(id)}
                onRenamePrompt={(id, title) => void handleRenamePrompt(id, title)}
                onDeletePrompt={(id) => void handleDeletePrompt(id)}
              />
            )}

            {activeSection === "favorites" && (
              <HistoryView
                items={history}
                favoritesOnly
                onOpenPrompt={handleOpenPrompt}
                onToggleFavorite={(id) => void handleToggleFavorite(id)}
                onRenamePrompt={(id, title) => void handleRenamePrompt(id, title)}
                onDeletePrompt={(id) => void handleDeletePrompt(id)}
              />
            )}

            {activeSection === "settings" && (
              <SettingsView
                settings={settings}
                onUpdateSettings={(next) => void updateSettings(next)}
                apiConfig={apiConfig}
                historyCount={history.length}
                userEmail={user.email ?? null}
                supabaseConfigured={supabaseConfigured}
                onSignOut={() => void handleSignOut()}
                onClearHistory={() => void handleClearHistory()}
              />
            )}

            {localPromptsToImport.length > 0 && !importDismissed && (
              <LocalImportBanner
                count={localPromptsToImport.length}
                importing={isImporting}
                error={importError}
                onConfirmImport={() => void handleConfirmImport()}
                onDismiss={() => setImportDismissed(true)}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
