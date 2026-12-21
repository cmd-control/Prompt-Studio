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
    ? "Starred prompts for quick reuse."
    : "Saved prompts stored locally in your browser.";

  return (
    <div className="flex-1 flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-[28px] md:text-[30px] font-semibold tracking-tight text-primary leading-tight">
            {title}
          </h1>
          <p className="mt-1 text-[14px] text-secondary">{subtitle}</p>
        </div>

        <div className="w-full sm:w-64">
          <input
            type="search"
            aria-label={`Search ${title.toLowerCase()}`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
            className="apple-focus w-full rounded-md border bg-elevated/50 px-3 py-1.5 text-[13.5px] text-primary placeholder:text-tertiary"
            style={{ borderColor: "var(--hairline-separator)" }}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="flex-1 min-h-[320px] rounded-lg border bg-canvas px-6 py-14 flex flex-col items-center justify-center text-center"
          style={{ borderColor: "var(--hairline-separator)" }}
        >
          <p className="text-[15px] font-medium text-primary">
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
              ? "Mark a saved prompt as a favorite to keep it here."
              : "Generate a prompt in Prompt Studio and click Save."}
          </p>
        </div>
      ) : (
        <div
          className="flex-1 min-h-[420px] grid grid-cols-1 lg:grid-cols-12 rounded-lg border bg-canvas overflow-hidden divide-y lg:divide-y-0 lg:divide-x"
          style={{ borderColor: "var(--hairline-separator)" }}
        >
          {/* Apple Notes-inspired list */}
          <div
            className="lg:col-span-5 max-h-[380px] lg:max-h-none overflow-y-auto divide-y"
            style={{ borderColor: "var(--hairline-separator)" }}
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
                  className={`apple-focus cursor-pointer px-4 py-3 transition-colors duration-150 ${
                    isSelected
                      ? "bg-[var(--nav-selected-bg)]"
                      : "hover:bg-[var(--hover-bg)]"
                  }`}
                  style={{ borderColor: "var(--hairline-separator)" }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[13.5px] font-semibold text-primary line-clamp-1">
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
                      className="apple-focus shrink-0 text-[13px] leading-none px-1 py-0.5 rounded hover:bg-[var(--hover-bg)] transition-colors duration-150"
                      style={{
                        color: item.isFavorite ? "var(--accent-color)" : "var(--label-tertiary)",
                      }}
                    >
                      {item.isFavorite ? "★" : "☆"}
                    </button>
                  </div>
                  <p className="mt-1 text-[13px] text-secondary line-clamp-1">
                    {item.originalInput}
                  </p>
                  <p className="mt-1 text-[12px] text-tertiary">
                    {formatShortDate(item.createdAt)}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Detail reading pane */}
          {activeItem && (
            <div
              className="lg:col-span-7 flex flex-col justify-between"
              style={{ borderColor: "var(--hairline-separator)" }}
            >
              <div className="flex-1 overflow-y-auto">
                <div
                  className="px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3"
                  style={{ borderColor: "var(--hairline-separator)" }}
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
                        className="apple-focus flex-1 rounded-md border bg-canvas px-2.5 py-1 text-[14px] font-medium text-primary"
                        style={{ borderColor: "var(--hairline-separator)" }}
                      />
                    </form>
                  ) : (
                    <div>
                      <h2 className="text-[15px] font-semibold text-primary">
                        {activeItem.title}
                      </h2>
                      <p className="text-[12px] text-tertiary">
                        {formatShortDate(activeItem.createdAt)}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenPrompt(activeItem)}
                      className="apple-focus rounded-md px-3 py-1.5 text-[13px] font-medium bg-accent text-white hover:bg-accent-hover active:scale-[0.98] transition-all duration-150"
                    >
                      Open in Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(activeItem)}
                      className="apple-focus rounded-md px-2.5 py-1.5 text-[13px] font-medium text-primary hover:bg-[var(--hover-bg)] transition-colors duration-150"
                    >
                      {copiedId === activeItem.id ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>

                <div className="p-5 space-y-5">
                  <div className="space-y-1.5">
                    <div className="text-[13px] font-medium text-secondary">
                      Original Idea
                    </div>
                    <p className="text-[15px] leading-relaxed text-primary whitespace-pre-wrap">
                      {activeItem.originalInput}
                    </p>
                  </div>

                  <div
                    className="pt-4 border-t space-y-1.5"
                    style={{ borderColor: "var(--hairline-separator)" }}
                  >
                    <div className="text-[13px] font-medium text-secondary">
                      Generated Prompt
                    </div>
                    <div className="text-[15px] leading-[1.6] text-primary whitespace-pre-wrap">
                      {activeItem.generatedPrompt}
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="px-5 h-12 shrink-0 border-t bg-elevated/35 flex items-center justify-between gap-2"
                style={{ borderColor: "var(--hairline-separator)" }}
              >
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(activeItem.id)}
                    className="apple-focus rounded-md px-2.5 py-1 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] transition-colors duration-150"
                  >
                    {activeItem.isFavorite ? "Unfavorite" : "Favorite"}
                  </button>
                  <button
                    type="button"
                    onClick={() => startRename(activeItem)}
                    className="apple-focus rounded-md px-2.5 py-1 text-[13px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] transition-colors duration-150"
                  >
                    Rename
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onDeletePrompt(activeItem.id)}
                  className="apple-focus rounded-md px-2.5 py-1 text-[13px] font-medium hover:bg-[var(--hover-bg)] transition-colors duration-150"
                  style={{ color: "var(--destructive-color)" }}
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
