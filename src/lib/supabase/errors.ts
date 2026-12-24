interface ErrorLike {
  code?: string;
  message?: string;
  status?: number;
}

export function formatSupabaseError(err: unknown, fallback: string): string {
  const e = (err ?? {}) as ErrorLike;
  const code = (e.code ?? "").toUpperCase();
  const msg = (e.message ?? "").toLowerCase();

  if (code === "42501" || msg.includes("row-level security") || msg.includes("permission denied")) {
    return "You do not have permission to perform this action.";
  }

  if (code === "23505" || msg.includes("duplicate key")) {
    return "This item has already been saved.";
  }

  if (code === "PGRST301" || msg.includes("jwt expired") || msg.includes("invalid jwt")) {
    return "Your session has expired. Please sign in again.";
  }

  if (msg.includes("invalid login credentials")) {
    return "Incorrect email or password.";
  }

  if (msg.includes("email not confirmed")) {
    return "Please confirm your email address before signing in.";
  }

  if (msg.includes("failed to fetch") || msg.includes("networkerror") || msg.includes("network")) {
    return "Unable to reach Supabase. Check your internet connection and try again.";
  }

  if (code === "42P01" || msg.includes("does not exist")) {
    return "Database tables are not set up yet. Run the SQL migration in your Supabase project.";
  }

  return fallback;
}
