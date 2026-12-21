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
    }
  | {
      status: "complete";
      prompt: string;
      isDemo?: boolean;
    };

export interface ApiConfigStatus {
  configured: boolean;
  model: string;
  provider: string;
}
