import type {
  AppSettings,
  ClarificationAnswer,
  SavedPrompt,
  ThemePreference,
} from "@/types/prompt";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface SavedPromptRow {
  id: string;
  user_id: string;
  title: string;
  original_input: string;
  generated_prompt: string;
  clarifications: ClarificationAnswer[] | null;
  is_favorite: boolean;
  client_import_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserSettingsRow {
  user_id: string;
  theme: ThemePreference;
  demo_mode: boolean;
  display_name: string;
  updated_at: string;
}

export interface Database {
  public: {
    Tables: {
      saved_prompts: {
        Row: SavedPromptRow;
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          original_input: string;
          generated_prompt: string;
          clarifications?: ClarificationAnswer[] | null;
          is_favorite?: boolean;
          client_import_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          original_input?: string;
          generated_prompt?: string;
          clarifications?: ClarificationAnswer[] | null;
          is_favorite?: boolean;
          client_import_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_settings: {
        Row: UserSettingsRow;
        Insert: {
          user_id: string;
          theme?: ThemePreference;
          demo_mode?: boolean;
          display_name?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          theme?: ThemePreference;
          demo_mode?: boolean;
          display_name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export function mapSavedPromptRow(row: SavedPromptRow): SavedPrompt {
  return {
    id: row.id,
    title: row.title,
    originalInput: row.original_input,
    generatedPrompt: row.generated_prompt,
    clarifications: Array.isArray(row.clarifications) && row.clarifications.length > 0
      ? row.clarifications
      : undefined,
    isFavorite: row.is_favorite,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapUserSettingsRow(row: UserSettingsRow): AppSettings {
  const theme: ThemePreference =
    row.theme === "light" || row.theme === "dark" || row.theme === "system"
      ? row.theme
      : "light";
  return {
    theme,
    demoMode: Boolean(row.demo_mode),
    displayName: row.display_name ?? "",
  };
}
