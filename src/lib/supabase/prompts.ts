"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { buildImportPayload } from "@/lib/import";
import { derivePromptTitle } from "@/lib/storage";
import { formatSupabaseError } from "@/lib/supabase/errors";
import {
  mapSavedPromptRow,
  mapUserSettingsRow,
  type Database,
  type SavedPromptRow,
  type UserSettingsRow,
} from "@/types/database";
import type {
  AppSettings,
  ClarificationAnswer,
  SavedPrompt,
} from "@/types/prompt";

type Client = SupabaseClient;

export async function listUserPrompts(client: Client): Promise<SavedPrompt[]> {
  const { data, error } = await client
    .from("saved_prompts")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(formatSupabaseError(error, "Unable to load saved prompts."));
  }

  return ((data ?? []) as SavedPromptRow[]).map(mapSavedPromptRow);
}

export async function createUserPrompt(
  client: Client,
  params: {
    userId: string;
    originalInput: string;
    generatedPrompt: string;
    clarifications?: ClarificationAnswer[];
    title?: string;
  }
): Promise<SavedPrompt> {
  const originalInput = params.originalInput.trim();
  const generatedPrompt = params.generatedPrompt.trim();
  if (!originalInput || !generatedPrompt) {
    throw new Error("Prompt content cannot be empty.");
  }

  const title = (params.title?.trim() || derivePromptTitle(originalInput)).slice(0, 200);

  const { data, error } = await client
    .from("saved_prompts")
    .insert({
      user_id: params.userId,
      title,
      original_input: originalInput.slice(0, 20000),
      generated_prompt: generatedPrompt.slice(0, 40000),
      clarifications: params.clarifications?.length ? params.clarifications : null,
      is_favorite: false,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(formatSupabaseError(error, "Unable to save prompt."));
  }

  return mapSavedPromptRow(data as SavedPromptRow);
}

export async function updateUserPrompt(
  client: Client,
  params: {
    id: string;
    originalInput: string;
    generatedPrompt: string;
    clarifications?: ClarificationAnswer[];
    title?: string;
  }
): Promise<SavedPrompt> {
  const originalInput = params.originalInput.trim();
  const generatedPrompt = params.generatedPrompt.trim();
  if (!originalInput || !generatedPrompt) {
    throw new Error("Prompt content cannot be empty.");
  }

  const patch: Database["public"]["Tables"]["saved_prompts"]["Update"] = {
    original_input: originalInput.slice(0, 20000),
    generated_prompt: generatedPrompt.slice(0, 40000),
    clarifications: params.clarifications?.length ? params.clarifications : null,
  };
  if (params.title?.trim()) {
    patch.title = params.title.trim().slice(0, 200);
  }

  const { data, error } = await client
    .from("saved_prompts")
    .update(patch)
    .eq("id", params.id)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(formatSupabaseError(error, "Unable to update prompt."));
  }

  return mapSavedPromptRow(data as SavedPromptRow);
}

export async function toggleUserPromptFavorite(
  client: Client,
  id: string,
  nextFavorite: boolean
): Promise<SavedPrompt> {
  const { data, error } = await client
    .from("saved_prompts")
    .update({ is_favorite: nextFavorite })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(formatSupabaseError(error, "Unable to update favorite status."));
  }

  return mapSavedPromptRow(data as SavedPromptRow);
}

export async function renameUserPrompt(
  client: Client,
  id: string,
  newTitle: string
): Promise<SavedPrompt> {
  const trimmed = newTitle.trim();
  if (!trimmed) {
    throw new Error("Prompt title cannot be empty.");
  }

  const { data, error } = await client
    .from("saved_prompts")
    .update({ title: trimmed.slice(0, 200) })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(formatSupabaseError(error, "Unable to rename prompt."));
  }

  return mapSavedPromptRow(data as SavedPromptRow);
}

export async function deleteUserPrompt(client: Client, id: string): Promise<void> {
  const { error } = await client.from("saved_prompts").delete().eq("id", id);

  if (error) {
    throw new Error(formatSupabaseError(error, "Unable to delete prompt."));
  }
}

export async function deleteAllUserPrompts(
  client: Client,
  userId: string
): Promise<void> {
  const { error } = await client
    .from("saved_prompts")
    .delete()
    .eq("user_id", userId);

  if (error) {
    throw new Error(formatSupabaseError(error, "Unable to clear saved prompts."));
  }
}

export async function importLocalPromptsToSupabase(
  client: Client,
  userId: string,
  localPrompts: SavedPrompt[]
): Promise<{ importedCount: number }> {
  const payload = buildImportPayload(localPrompts, userId);
  if (payload.length === 0) {
    return { importedCount: 0 };
  }

  const { error } = await client
    .from("saved_prompts")
    .upsert(payload, {
      onConflict: "user_id,client_import_id",
      ignoreDuplicates: true,
    });

  if (error) {
    throw new Error(
      formatSupabaseError(error, "Unable to import local prompts to your account.")
    );
  }

  return { importedCount: payload.length };
}

export async function fetchUserSettings(
  client: Client,
  userId: string
): Promise<AppSettings | null> {
  const { data, error } = await client
    .from("user_settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(formatSupabaseError(error, "Unable to load settings."));
  }

  return data ? mapUserSettingsRow(data as UserSettingsRow) : null;
}

export async function upsertUserSettings(
  client: Client,
  userId: string,
  settings: AppSettings
): Promise<AppSettings> {
  const { data, error } = await client
    .from("user_settings")
    .upsert(
      {
        user_id: userId,
        theme: settings.theme,
        demo_mode: Boolean(settings.demoMode),
        display_name: (settings.displayName ?? "").slice(0, 100),
      },
      { onConflict: "user_id" }
    )
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(formatSupabaseError(error, "Unable to save settings."));
  }

  return mapUserSettingsRow(data as UserSettingsRow);
}
