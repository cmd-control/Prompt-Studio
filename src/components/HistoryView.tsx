"use client";

import { useMemo, useState } from "react";
import { filterSavedPrompts } from "@/lib/storage";
import type { SavedPrompt } from "@/types/prompt";

interface HistoryViewProps {
  items: SavedPrompt[];
  favoritesOnly?: boolean;
  onOpenPrompt: (item: SavedPrompt) => void;
  onToggleFavorite: (id: string) => void;
  onRenamePrompt: (id: string, title: string) => void;
  onDeletePrompt: (id: string) => void;
}

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export function HistoryView({
  items,
  favoritesOnly = false,
  onOpenPrompt,
  onToggleFavorite,
  onRenamePrompt,
  onDeletePrompt,
}: HistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(
    () => filterSavedPrompts(items, searchQuery, favoritesOnly),
    [items, searchQuery, favoritesOnly]
  );

  const activeItem =
    filtered.find((item) => item.id === selectedId) ?? filtered[0] ?? null;

  const startRename = (item: SavedPrompt) => {
    setEditingId(item.id);
    setDraftTitle(item.title);
  };

  const commitRename = (id: string) => {
    if (draftTitle.trim()) {
      onRenamePrompt(id, draftTitle.trim());
    }
    setEditingId(null);
  };

  const handleCopy = async (item: SavedPrompt) => {
    try {
      await navigator.clipboard.writeText(item.generatedPrompt);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  const title = favoritesOnly ? "Favorites" : "History";
  const subtitle = favoritesOnly
    ? "Your starred prompts for quick reuse."
    : "Saved prompts stored locally in your browser.";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-primary">
            {title}
          </h1>
          <p className="mt-1 text-[15px] text-secondary">{subtitle}</p>
        </div>

        <div className="w-full sm:w-72">
          <input
            type="search"
            aria-label={`Search ${title.toLowerCase()}`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search saved prompts…"
            className="apple-focus w-full rounded-xl border bg-surface px-3.5 py-2 text-[14px] text-primary placeholder:text-tertiary"
            style={{ borderColor: "var(--border-subtle)" }}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="rounded-2xl border bg-surface p-10 text-center"
          style={{
            borderColor: "var(--border-subtle)",
            boxShadow: "var(--shadow-panel)",
          }}
        >
          <p className="text-[15px] font-medium text-primary">
            {searchQuery.trim()
              ? "No matching prompts found."
              : favoritesOnly
              ? "No favorite prompts yet."
              : "No saved prompts yet."}
          </p>
          <p className="mt-1 text-[13px] text-secondary">
            {searchQuery.trim()
              ? "Try a different search term."
              : favoritesOnly
              ? "Mark a saved prompt as a favorite to keep it here."
              : "Generate a prompt in Prompt Studio and click Save."}
          </p>
        </div>
      ) : (
        <div
          className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border bg-surface overflow-hidden"
          style={{
            borderColor: "var(--border-subtle)",
            boxShadow: "var(--shadow-panel)",
          }}
        >
          {/* Apple Notes-inspired list */}
          <div
            className="lg:col-span-5 border-b lg:border-b-0 lg:border-r max-h-[460px] lg:max-h-[600px] overflow-y-auto divide-y"
            style={{ borderColor: "var(--border-subtle)" }}
          >
            {filtered.map((item) => {
              const isSelected = activeItem?.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedId(item.id);
                    }
                  }}
                  className={`apple-focus cursor-pointer px-4 py-3.5 transition-colors ${
                    isSelected
                      ? "bg-[var(--bg-surface-secondary)]"
                      : "hover:bg-[var(--bg-surface-secondary)]/50"
                  }`}
                  style={{ borderColor: "var(--border-subtle)" }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[14px] font-medium text-primary line-clamp-1">
                      {item.title}
                    </h3>
                    <button
                      type="button"
                      aria-label={
                        item.isFavorite ? "Remove from favorites" : "Add to favorites"
                      }
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(item.id);
                      }}
                      className="apple-focus shrink-0 text-[14px] leading-none px-1 py-0.5 rounded hover:bg-surface transition-colors"
                      style={{
                        color: item.isFavorite ? "var(--accent)" : "var(--text-tertiary)",
                      }}
                    >
                      {item.isFavorite ? "★" : "☆"}
                    </button>
                  </div>
                  <p className="mt-1 text-[13px] text-secondary line-clamp-2">
                    {item.originalInput}
                  </p>
                  <p className="mt-1.5 text-[12px] text-tertiary">
                    {formatShortDate(item.createdAt)}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Detail pane */}
          {activeItem && (
            <div className="lg:col-span-7 p-5 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  {editingId === activeItem.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitRename(activeItem.id);
                      }}
                      className="flex items-center gap-2 flex-1"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onBlur={() => commitRename(activeItem.id)}
                        className="apple-focus flex-1 rounded-lg border bg-[var(--bg-canvas)] px-3 py-1.5 text-[15px] font-medium text-primary"
                        style={{ borderColor: "var(--border-strong)" }}
                      />
                    </form>
                  ) : (
                    <div>
                      <h2 className="text-[17px] font-semibold text-primary">
                        {activeItem.title}
                      </h2>
                      <p className="mt-0.5 text-[12px] text-tertiary">
                        Created {formatShortDate(activeItem.createdAt)}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenPrompt(activeItem)}
                      className="apple-focus rounded-lg px-3 py-1.5 text-[13px] font-medium bg-accent text-white hover:bg-accent-hover active:scale-[0.98] transition-all"
                    >
                      Open in Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(activeItem)}
                      className="apple-focus rounded-lg px-3 py-1.5 text-[13px] font-medium bg-[var(--bg-surface-secondary)] text-primary hover:opacity-85 transition-opacity"
                    >
                      {copiedId === activeItem.id ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[13px] font-medium text-secondary">
                    Original Idea
                  </div>
                  <div
                    className="rounded-xl border bg-[var(--bg-canvas)]/50 px-3.5 py-2.5 text-[14px] text-primary whitespace-pre-wrap"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    {activeItem.originalInput}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[13px] font-medium text-secondary">
                    Generated Prompt
                  </div>
                  <div
                    className="rounded-xl border bg-[var(--bg-canvas)]/50 px-3.5 py-3 text-[14px] leading-relaxed text-primary whitespace-pre-wrap max-h-[300px] overflow-y-auto"
                    style={{ borderColor: "var(--border-subtle)" }}
                  >
                    {activeItem.generatedPrompt}
                  </div>
                </div>
              </div>

              <div
                className="pt-3 border-t flex items-center justify-between gap-2"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(activeItem.id)}
                    className="apple-focus rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--bg-surface-secondary)] transition-colors"
                  >
                    {activeItem.isFavorite ? "Unfavorite" : "Favorite"}
                  </button>
                  <button
                    type="button"
                    onClick={() => startRename(activeItem)}
                    className="apple-focus rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--bg-surface-secondary)] transition-colors"
                  >
                    Rename
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onDeletePrompt(activeItem.id)}
                  className="apple-focus rounded-lg px-2.5 py-1.5 text-[13px] font-medium hover:bg-[var(--bg-surface-secondary)] transition-colors"
                  style={{ color: "var(--danger)" }}
                >
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
