import type { AppSettings, ClarificationAnswer, SavedPrompt } from "@/types/prompt";

export const HISTORY_STORAGE_KEY = "prompt-studio-history-v1";
export const SETTINGS_STORAGE_KEY = "prompt-studio-settings-v1";

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "light",
  demoMode: false,
  displayName: "Ayush",
};

function getStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window !== "undefined" && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function derivePromptTitle(input: string, maxLength = 52): string {
  const cleaned = input.trim().replace(/\s+/g, " ");
  if (!cleaned) return "Untitled Prompt";
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, maxLength - 1).trimEnd()}…`;
}

export function loadHistory(storage?: Storage): SavedPrompt[] {
  const store = getStorage(storage);
  if (!store) return [];

  try {
    const raw = store.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedPrompt =>
        typeof item === "object" &&
        item !== null &&
        typeof item.id === "string" &&
        typeof item.originalInput === "string" &&
        typeof item.generatedPrompt === "string"
    );
  } catch {
    return [];
  }
}

export function saveHistory(items: SavedPrompt[], storage?: Storage): void {
  const store = getStorage(storage);
  if (!store) return;
  store.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items));
}

export function createSavedPromptRecord(params: {
  originalInput: string;
  generatedPrompt: string;
  clarifications?: ClarificationAnswer[];
  title?: string;
  id?: string;
  now?: Date;
}): SavedPrompt {
  const nowIso = (params.now ?? new Date()).toISOString();
  const id =
    params.id ??
    (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `prompt-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  return {
    id,
    title: params.title?.trim() || derivePromptTitle(params.originalInput),
    originalInput: params.originalInput,
    generatedPrompt: params.generatedPrompt,
    clarifications: params.clarifications?.length ? params.clarifications : undefined,
    createdAt: nowIso,
    updatedAt: nowIso,
    isFavorite: false,
  };
}

export function upsertSavedPrompt(
  items: SavedPrompt[],
  record: SavedPrompt
): SavedPrompt[] {
  const existingIndex = items.findIndex((item) => item.id === record.id);
  if (existingIndex === -1) {
    return [record, ...items];
  }
  const updated = [...items];
  updated[existingIndex] = {
    ...record,
    updatedAt: new Date().toISOString(),
  };
  return updated;
}

export function toggleFavoritePrompt(items: SavedPrompt[], id: string): SavedPrompt[] {
  return items.map((item) =>
    item.id === id
      ? { ...item, isFavorite: !item.isFavorite, updatedAt: new Date().toISOString() }
      : item
  );
}

export function renameSavedPrompt(
  items: SavedPrompt[],
  id: string,
  newTitle: string
): SavedPrompt[] {
  const trimmed = newTitle.trim();
  if (!trimmed) return items;
  return items.map((item) =>
    item.id === id
      ? { ...item, title: trimmed, updatedAt: new Date().toISOString() }
      : item
  );
}

export function deleteSavedPrompt(items: SavedPrompt[], id: string): SavedPrompt[] {
  return items.filter((item) => item.id !== id);
}

export function filterSavedPrompts(
  items: SavedPrompt[],
  query: string,
  favoritesOnly = false
): SavedPrompt[] {
  const normalized = query.trim().toLowerCase();
  return items.filter((item) => {
    if (favoritesOnly && !item.isFavorite) return false;
    if (!normalized) return true;
    return (
      item.title.toLowerCase().includes(normalized) ||
      item.originalInput.toLowerCase().includes(normalized) ||
      item.generatedPrompt.toLowerCase().includes(normalized)
    );
  });
}

export function loadSettings(storage?: Storage): AppSettings {
  const store = getStorage(storage);
  if (!store) return DEFAULT_SETTINGS;

  try {
    const raw = store.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      theme:
        parsed.theme === "light" || parsed.theme === "dark" || parsed.theme === "system"
          ? parsed.theme
          : "light",
      demoMode: Boolean(parsed.demoMode),
      displayName: typeof parsed.displayName === "string" ? parsed.displayName : "",
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings, storage?: Storage): void {
  const store = getStorage(storage);
  if (!store) return;
  store.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}
