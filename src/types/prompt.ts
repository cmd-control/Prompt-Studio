export type NavSection = "studio" | "history" | "favorites" | "settings";

export type ThemePreference = "system" | "light" | "dark";

export interface ClarificationAnswer {
  question: string;
  answer: string;
}

export interface SavedPrompt {
  id: string;
  title: string;
  originalInput: string;
  generatedPrompt: string;
  clarifications?: ClarificationAnswer[];
  createdAt: string;
  updatedAt: string;
  isFavorite: boolean;
}

export interface AppSettings {
  theme: ThemePreference;
  demoMode: boolean;
  displayName?: string;
}

export interface GenerateRequestBody {
  input: string;
  clarifications?: ClarificationAnswer[];
  skipClarifications?: boolean;
  forceGenerate?: boolean;
  demoMode?: boolean;
}

export type GenerateResponseBody =
  | {
      status: "needs_clarification";
      questions: string[];
      isDemo?: boolean;
      fallbackUsed?: boolean;
      fallbackReason?: string;
    }
  | {
      status: "generated";
      prompt: string;
      isDemo?: boolean;
      fallbackUsed?: boolean;
      fallbackReason?: string;
    };

export interface ApiConfigStatus {
  configured: boolean;
  model: string;
  provider: string;
  supabaseConfigured?: boolean;
  missingSupabaseEnv?: string[];
}
