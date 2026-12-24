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
    ? "Bookmarked prompts for quick reuse."
    : "Saved prompts stored locally in your browser.";

  return (
    <div className="h-full w-full flex items-start justify-center px-3 sm:px-8 md:pl-20 md:pr-8 pt-16 sm:pt-20 pb-24 md:pt-22 md:pb-8 overflow-hidden">
      <section
        aria-label={title}
        className="glass-panel animate-panel-reveal w-full max-w-5xl h-full max-h-[calc(100dvh-10.5rem)] md:max-h-[calc(100dvh-7.5rem)] rounded-[22px] sm:rounded-[26px] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div
          className="px-6 py-4 border-b flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0"
          style={{ borderColor: "var(--glass-border-subtle)" }}
        >
          <div>
            <h1 className="font-display text-[20px] font-semibold tracking-tight text-primary leading-tight">
              {title}
            </h1>
            <p className="mt-0.5 text-[12.5px] text-secondary">{subtitle}</p>
          </div>

          <input
            type="search"
            aria-label={`Search ${title.toLowerCase()}`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search saved prompts…"
            className="apple-focus w-full sm:w-64 rounded-full border bg-white/60 dark:bg-black/25 px-3.5 py-1.5 text-[13px] text-primary placeholder:text-tertiary"
            style={{ borderColor: "var(--glass-border-subtle)" }}
          />
        </div>

        {/* Body */}
        {filtered.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-10 text-center">
            <p className="text-[14.5px] font-medium text-primary">
              {searchQuery.trim()
                ? "No matching prompts"
                : favoritesOnly
                ? "No favorite prompts yet"
                : "No saved prompts yet"}
            </p>
            <p className="mt-1 text-[13px] text-secondary">
              {searchQuery.trim()
                ? "Try a different search term."
                : favoritesOnly
                ? "Bookmark a saved prompt to keep it here."
                : "Generate a prompt in Prompt Studio and click Save."}
            </p>
          </div>
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x overflow-hidden" style={{ borderColor: "var(--glass-border-subtle)" }}>
            {/* List */}
            <div
              className="lg:col-span-5 max-h-[190px] lg:max-h-none overflow-y-auto soft-scroll divide-y"
              style={{ borderColor: "var(--glass-border-subtle)" }}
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
                    className={`apple-focus cursor-pointer px-5 py-3.5 transition-colors ${
                      isSelected
                        ? "bg-[var(--hover-bg)]"
                        : "hover:bg-[var(--hover-bg)]/60"
                    }`}
                    style={{ borderColor: "var(--glass-border-subtle)" }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[13.5px] font-medium text-primary line-clamp-1">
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
                        className="apple-focus shrink-0 text-[13px] leading-none px-1 py-0.5 rounded hover:bg-[var(--hover-bg)] transition-colors"
                        style={{
                          color: item.isFavorite
                            ? "var(--accent-color)"
                            : "var(--label-tertiary)",
                        }}
                      >
                        {item.isFavorite ? "★" : "☆"}
                      </button>
                    </div>
                    <p className="mt-1 text-[12.5px] text-secondary line-clamp-1">
                      {item.originalInput}
                    </p>
                    <p className="mt-1 text-[11.5px] text-tertiary">
                      {formatShortDate(item.createdAt)}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Detail pane */}
            {activeItem && (
              <div
                className="lg:col-span-7 flex flex-col min-h-0 flex-1 overflow-hidden"
                style={{ borderColor: "var(--glass-border-subtle)" }}
              >
                <div
                  className="px-5 py-3 border-b flex flex-wrap items-center justify-between gap-2 shrink-0"
                  style={{ borderColor: "var(--glass-border-subtle)" }}
                >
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
                        className="apple-focus flex-1 rounded-full border bg-white/75 dark:bg-black/25 px-3 py-1 text-[13.5px] font-medium text-primary"
                        style={{ borderColor: "var(--glass-border-subtle)" }}
                      />
                    </form>
                  ) : (
                    <div className="min-w-0">
                      <h2 className="text-[14.5px] font-semibold text-primary truncate">
                        {activeItem.title}
                      </h2>
                      <p className="text-[11.5px] text-tertiary">
                        {formatShortDate(activeItem.createdAt)}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenPrompt(activeItem)}
                      className="apple-focus rounded-full px-3.5 py-1 text-[12.5px] font-medium text-white active:scale-95 transition-all"
                      style={{ backgroundColor: "var(--accent-color)" }}
                    >
                      Open in Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(activeItem)}
                      className="apple-focus rounded-full px-3 py-1 text-[12.5px] font-medium text-primary hover:bg-[var(--hover-bg)] transition-colors"
                    >
                      {copiedId === activeItem.id ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto soft-scroll p-5 space-y-4">
                  <div className="space-y-1">
                    <div className="text-[12px] font-medium text-secondary">
                      Original Idea
                    </div>
                    <p className="text-[14px] leading-relaxed text-primary whitespace-pre-wrap">
                      {activeItem.originalInput}
                    </p>
                  </div>

                  <div
                    className="pt-4 border-t space-y-1"
                    style={{ borderColor: "var(--glass-border-subtle)" }}
                  >
                    <div className="text-[12px] font-medium text-secondary">
                      Generated Prompt
                    </div>
                    <div className="text-[14px] leading-[1.65] text-primary whitespace-pre-wrap">
                      {activeItem.generatedPrompt}
                    </div>
                  </div>
                </div>

                <div
                  className="px-5 py-2.5 border-t flex items-center justify-between gap-2 shrink-0"
                  style={{ borderColor: "var(--glass-border-subtle)" }}
                >
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(activeItem.id)}
                      className="apple-focus rounded-full px-3 py-1 text-[12.5px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] transition-colors"
                    >
                      {activeItem.isFavorite ? "Unfavorite" : "Favorite"}
                    </button>
                    <button
                      type="button"
                      onClick={() => startRename(activeItem)}
                      className="apple-focus rounded-full px-3 py-1 text-[12.5px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] transition-colors"
                    >
                      Rename
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeletePrompt(activeItem.id)}
                    className="apple-focus rounded-full px-3 py-1 text-[12.5px] font-medium hover:bg-[var(--hover-bg)] transition-colors"
                    style={{ color: "var(--destructive-color)" }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
