export interface PublicSupabaseEnv {
  url: string;
  anonKey: string;
}

export function getPublicSupabaseEnv(): PublicSupabaseEnv | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim();

  if (!url || !anonKey) {
    return null;
  }

  try {
    new URL(url);
  } catch {
    return null;
  }

  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getPublicSupabaseEnv() !== null;
}

export function getMissingSupabaseEnvVars(): string[] {
  const missing: string[] = [];
  if (!(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim()) {
    missing.push("NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "").trim()) {
    missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  return missing;
}
