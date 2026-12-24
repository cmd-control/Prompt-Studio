import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface ServerSupabaseAdmin {
  client: SupabaseClient;
  ownerUserId: string;
}

export function getSupabaseAdmin(): ServerSupabaseAdmin | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  const ownerUserId = (process.env.PROMPT_STUDIO_OWNER_USER_ID ?? "").trim();

  if (!url || !serviceRoleKey || !ownerUserId) {
    return null;
  }

  try {
    new URL(url);
  } catch {
    return null;
  }

  const client = createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return { client, ownerUserId };
}

export function getMissingServerSupabaseVars(): string[] {
  const missing: string[] = [];
  if (!(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim()) {
    missing.push("NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!(process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim()) {
    missing.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  if (!(process.env.PROMPT_STUDIO_OWNER_USER_ID ?? "").trim()) {
    missing.push("PROMPT_STUDIO_OWNER_USER_ID");
  }
  return missing;
}
