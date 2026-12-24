"use client";

import { useState } from "react";
import type { ApiConfigStatus, AppSettings, ThemePreference } from "@/types/prompt";

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  apiConfig: ApiConfigStatus | null;
  historyCount: number;
  userEmail: string | null;
  supabaseConfigured: boolean;
  onSignOut: () => void;
  onClearHistory: () => void;
}

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string }> = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export function SettingsView({
  settings,
  onUpdateSettings,
  apiConfig,
  historyCount,
  userEmail,
  supabaseConfigured,
  onSignOut,
  onClearHistory,
}: SettingsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="h-full w-full flex items-start justify-center px-4 sm:px-8 md:pl-20 md:pr-8 pt-20 pb-20 md:pt-22 md:pb-8 overflow-hidden">
      <section
        aria-label="Settings"
        className="glass-panel animate-panel-reveal w-full max-w-2xl max-h-[calc(100dvh-11rem)] md:max-h-[calc(100dvh-7.5rem)] rounded-[26px] flex flex-col overflow-hidden"
      >
        <div
          className="px-6 py-4 border-b shrink-0"
          style={{ borderColor: "var(--glass-border-subtle)" }}
        >
          <h1 className="font-display text-[20px] font-semibold tracking-tight text-primary leading-tight">
            Settings
          </h1>
          <p className="mt-0.5 text-[12.5px] text-secondary">
            Personalize your workspace, appearance, and Gemini connection.
          </p>
        </div>

        <div
          className="flex-1 overflow-y-auto soft-scroll divide-y"
          style={{ borderColor: "var(--glass-border-subtle)" }}
        >
          {/* Account & Session */}
          <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[14px] font-medium text-primary">Account</h2>
              <p className="mt-0.5 text-[12.5px] text-secondary truncate">
                {userEmail ?? "Signed in"} ·{" "}
                {supabaseConfigured ? "Supabase connected" : "Supabase not configured"}
              </p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="apple-focus self-start sm:self-auto rounded-full px-3.5 py-1.5 text-[12.5px] font-medium text-primary border hover:bg-[var(--hover-bg)] transition-colors"
              style={{ borderColor: "var(--glass-border-subtle)" }}
            >
              Sign Out
            </button>
          </div>

          {/* Personal Workspace Name */}
          <div
            className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            style={{ borderColor: "var(--glass-border-subtle)" }}
          >
            <div>
              <h2 className="text-[14px] font-medium text-primary">Workspace Name</h2>
              <p className="mt-0.5 text-[12.5px] text-secondary">
                Displayed in the top floating bar. Stored locally.
              </p>
            </div>
            <input
              type="text"
              aria-label="Workspace Name"
              value={settings.displayName ?? ""}
              onChange={(e) =>
                onUpdateSettings({ ...settings, displayName: e.target.value })
              }
              placeholder="Your Name"
              className="apple-focus w-full sm:w-52 rounded-full border bg-white/65 dark:bg-black/25 px-3.5 py-1.5 text-[13px] text-primary placeholder:text-tertiary"
              style={{ borderColor: "var(--glass-border-subtle)" }}
            />
          </div>

          {/* Appearance */}
          <div
            className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            style={{ borderColor: "var(--glass-border-subtle)" }}
          >
            <div>
              <h2 className="text-[14px] font-medium text-primary">Appearance</h2>
              <p className="mt-0.5 text-[12.5px] text-secondary">
                Choose light, dark, or match your system appearance.
              </p>
            </div>
            <div
              role="radiogroup"
              aria-label="Theme preference"
              className="inline-flex rounded-full p-0.5 border bg-white/40 dark:bg-black/25"
              style={{ borderColor: "var(--glass-border-subtle)" }}
            >
              {THEME_OPTIONS.map((option) => {
                const selected = settings.theme === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() =>
                      onUpdateSettings({ ...settings, theme: option.value })
                    }
                    className={`apple-focus rounded-full px-3.5 py-1 text-[12.5px] font-medium transition-colors ${
                      selected
                        ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]"
                        : "text-secondary hover:text-primary"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gemini Provider Status */}
          <div
            className="px-6 py-4 space-y-3"
            style={{ borderColor: "var(--glass-border-subtle)" }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-[14px] font-medium text-primary">
                  Gemini Provider Status
                </h2>
                <p className="mt-0.5 text-[12.5px] text-secondary">
                  API credentials are stored server-side in environment variables.
                </p>
              </div>
              <span
                className="text-[12.5px] font-medium shrink-0"
                style={{
                  color: settings.demoMode
                    ? "var(--label-secondary)"
                    : apiConfig?.configured
                    ? "var(--success-color)"
                    : "var(--label-secondary)",
                }}
              >
                {settings.demoMode
                  ? "Demonstration or fallback mode"
                  : apiConfig === null
                  ? "Checking…"
                  : apiConfig.configured
                  ? "Gemini configured"
                  : "Gemini not configured"}
              </span>
            </div>

            {apiConfig && (
              <div className="text-[12.5px] text-secondary flex flex-wrap gap-x-6 gap-y-1">
                <span>
                  Model: <span className="text-primary font-medium">{apiConfig.model}</span>
                </span>
                <span>
                  Provider:{" "}
                  <span className="text-primary font-medium">{apiConfig.provider}</span>
                </span>
              </div>
            )}

            {apiConfig && !apiConfig.configured && (
              <div className="glass-sub rounded-2xl px-3.5 py-2.5 text-[12.5px] text-secondary space-y-1">
                <p className="text-primary font-medium">Setup instructions</p>
                <p>
                  Copy <code className="font-mono text-[11.5px]">.env.example</code> to{" "}
                  <code className="font-mono text-[11.5px]">.env.local</code>, add your{" "}
                  <code className="font-mono text-[11.5px]">GEMINI_API_KEY</code> and{" "}
                  <code className="font-mono text-[11.5px]">GEMINI_MODEL</code>, and restart the
                  server.
                </p>
              </div>
            )}
          </div>

          {/* Demonstration Mode */}
          <div
            className="px-6 py-4 flex items-center justify-between gap-4"
            style={{ borderColor: "var(--glass-border-subtle)" }}
          >
            <div>
              <h3 className="text-[14px] font-medium text-primary">
                Demonstration Mode
              </h3>
              <p className="mt-0.5 text-[12.5px] text-secondary">
                Preview prompt generation locally without calling Gemini.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.demoMode}
              aria-label="Toggle Demonstration Mode"
              onClick={() =>
                onUpdateSettings({ ...settings, demoMode: !settings.demoMode })
              }
              className="apple-focus relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150"
              style={{
                backgroundColor: settings.demoMode
                  ? "var(--accent-color)"
                  : "var(--glass-border-subtle)",
              }}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-150 mt-0.5 ${
                  settings.demoMode ? "translate-x-5.5" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          {/* Saved Prompts */}
          <div
            className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            style={{ borderColor: "var(--glass-border-subtle)" }}
          >
            <div>
              <h2 className="text-[14px] font-medium text-primary">
                Saved Prompts
              </h2>
              <p className="mt-0.5 text-[12.5px] text-secondary">
                {historyCount === 0
                  ? "No prompts saved in your account."
                  : `${historyCount} saved ${historyCount === 1 ? "prompt" : "prompts"} synced to Supabase.`}
              </p>
            </div>
            {historyCount > 0 && (
              <div className="flex items-center gap-2">
                {confirmClear ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onClearHistory();
                        setConfirmClear(false);
                      }}
                      className="apple-focus rounded-full px-3.5 py-1 text-[12.5px] font-medium text-white hover:opacity-90 transition-opacity"
                      style={{ backgroundColor: "var(--destructive-color)" }}
                    >
                      Confirm Clear
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="apple-focus rounded-full px-3 py-1 text-[12.5px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] transition-colors"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="apple-focus rounded-full px-3 py-1 text-[12.5px] font-medium hover:bg-[var(--hover-bg)] transition-colors"
                    style={{ color: "var(--destructive-color)" }}
                  >
                    Clear All History
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
