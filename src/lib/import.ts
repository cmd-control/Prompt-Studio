import type { Database } from "@/types/database";
import type { SavedPrompt } from "@/types/prompt";

type SavedPromptInsert = Database["public"]["Tables"]["saved_prompts"]["Insert"];

export function buildClientImportId(item: SavedPrompt): string {
  const rawId = item.id.trim() || "legacy";
  const created = item.createdAt?.trim() || "";
  return `local:${rawId}:${created}`;
}

export function buildImportPayload(
  localPrompts: SavedPrompt[],
  userId: string
): SavedPromptInsert[] {
  const seen = new Set<string>();
  const rows: SavedPromptInsert[] = [];

  for (const item of localPrompts) {
    const originalInput = item.originalInput.trim();
    const generatedPrompt = item.generatedPrompt.trim();
    if (!originalInput || !generatedPrompt) continue;

    const clientImportId = buildClientImportId(item);
    if (seen.has(clientImportId)) continue;
    seen.add(clientImportId);

    const title = (item.title.trim() || originalInput.slice(0, 52)).slice(0, 200);
    const createdAt = isValidIsoDate(item.createdAt)
      ? item.createdAt
      : new Date().toISOString();
    const updatedAt = isValidIsoDate(item.updatedAt) ? item.updatedAt : createdAt;

    rows.push({
      user_id: userId,
      title,
      original_input: originalInput.slice(0, 20000),
      generated_prompt: generatedPrompt.slice(0, 40000),
      clarifications: item.clarifications?.length ? item.clarifications : null,
      is_favorite: Boolean(item.isFavorite),
      client_import_id: clientImportId,
      created_at: createdAt,
      updated_at: updatedAt,
    });
  }

  return rows;
}

function isValidIsoDate(value?: string): boolean {
  if (!value || typeof value !== "string") return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
}
