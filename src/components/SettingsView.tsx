"use client";

import { useState } from "react";
import type { ApiConfigStatus, AppSettings, ThemePreference } from "@/types/prompt";

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  apiConfig: ApiConfigStatus | null;
  historyCount: number;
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
  onClearHistory,
}: SettingsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-[26px] font-semibold tracking-tight text-primary leading-snug">
          Settings
        </h1>
        <p className="mt-0.5 text-[13px] text-secondary">
          Appearance, AI connection, and local storage.
        </p>
      </div>

      {/* Appearance */}
      <section
        className="rounded-[11px] border bg-editor overflow-hidden"
        style={{ borderColor: "var(--hairline-separator)" }}
      >
        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-[14.5px] font-medium text-primary">Appearance</h2>
            <p className="mt-0.5 text-[13px] text-secondary">
              Choose light, dark, or match your system appearance.
            </p>
          </div>
          <div
            role="radiogroup"
            aria-label="Theme preference"
            className="inline-flex rounded-md p-0.5 bg-canvas border"
            style={{ borderColor: "var(--hairline-separator)" }}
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
                  className={`apple-focus rounded px-3 py-1 text-[13px] font-medium transition-colors duration-150 ${
                    selected
                      ? "bg-editor text-primary"
                      : "text-secondary hover:text-primary"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Server AI Integration */}
      <section
        className="rounded-[11px] border bg-editor overflow-hidden divide-y"
        style={{ borderColor: "var(--hairline-separator)" }}
      >
        <div className="px-5 py-4 space-y-3" style={{ borderColor: "var(--hairline-separator)" }}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-[14.5px] font-medium text-primary">
                Gemini Provider Status
              </h2>
              <p className="mt-0.5 text-[13px] text-secondary">
                API credentials are stored server-side in environment variables.
              </p>
            </div>
            <span
              className="text-[13px] font-medium"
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
            <div className="text-[13px] text-secondary flex flex-wrap gap-x-6 gap-y-1">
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
            <div
              className="rounded-md border px-3.5 py-3 text-[13px] text-secondary bg-elevated space-y-1"
              style={{ borderColor: "var(--hairline-separator)" }}
            >
              <p className="text-primary font-medium">Setup instructions</p>
              <p>
                Copy <code className="font-mono text-[12px]">.env.example</code> to{" "}
                <code className="font-mono text-[12px]">.env.local</code>, add your{" "}
                <code className="font-mono text-[12px]">GEMINI_API_KEY</code> and{" "}
                <code className="font-mono text-[12px]">GEMINI_MODEL</code>, and restart the
                server.
              </p>
            </div>
          )}
        </div>

        <div
          className="px-5 py-4 flex items-center justify-between gap-4"
          style={{ borderColor: "var(--hairline-separator)" }}
        >
          <div>
            <h3 className="text-[14.5px] font-medium text-primary">
              Demonstration Mode
            </h3>
            <p className="mt-0.5 text-[13px] text-secondary">
              Preview prompt generation and clarification questions locally without an API key.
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
            className={`apple-focus relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150 ${
              settings.demoMode ? "bg-accent" : "bg-[var(--hairline-separator)]"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform duration-150 mt-0.5 ${
                settings.demoMode ? "translate-x-5.5" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>
      </section>

      {/* Local Data */}
      <section
        className="rounded-[11px] border bg-editor overflow-hidden"
        style={{ borderColor: "var(--hairline-separator)" }}
      >
        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-[14.5px] font-medium text-primary">
              Saved Prompts
            </h2>
            <p className="mt-0.5 text-[13px] text-secondary">
              {historyCount === 0
                ? "No prompts saved in this browser."
                : `${historyCount} saved ${historyCount === 1 ? "prompt" : "prompts"} stored locally in your browser.`}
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
                    className="apple-focus rounded-md px-3 py-1.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: "var(--destructive-color)" }}
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="apple-focus rounded-md px-3 py-1.5 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] transition-colors duration-150"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="apple-focus rounded-md px-3 py-1.5 text-[13px] font-medium hover:bg-[var(--hover-bg)] transition-colors duration-150"
                  style={{ color: "var(--destructive-color)" }}
                >
                  Clear All History
                </button>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
