"use client";

import { useState } from "react";
import { formatSupabaseError } from "@/lib/supabase/errors";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface AuthGateProps {
  supabaseConfigured: boolean;
  missingEnvVars: string[];
  initialAuthError?: string | null;
}

export function AuthGate({
  supabaseConfigured,
  missingEnvVars,
  initialAuthError,
}: AuthGateProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(initialAuthError ?? null);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please enter both your email and password.");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase is not configured. Check your environment variables.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (signInError) {
        setError(formatSupabaseError(signInError, "Unable to sign in. Please try again."));
      }
    } catch (err) {
      setError(formatSupabaseError(err, "Network error while signing in."));
    } finally {
      setSubmitting(false);
    }
  };

  if (!supabaseConfigured) {
    return (
      <div className="h-full w-full flex items-center justify-center px-4 sm:px-8 pt-16 pb-10">
        <section
          aria-label="Supabase setup required"
          className="glass-panel animate-panel-reveal w-full max-w-lg rounded-[26px] p-6 sm:p-7 space-y-4"
        >
          <div className="space-y-1">
            <h1 className="font-display text-[22px] font-semibold tracking-tight text-primary">
              Connect Supabase
            </h1>
            <p className="text-[13.5px] leading-relaxed text-secondary">
              Prompt Studio uses Supabase for private sign-in and cloud storage.
              Supabase is not configured yet for this environment.
            </p>
          </div>

          <div className="glass-sub rounded-2xl p-4 space-y-2 text-[12.5px]">
            <p className="font-medium text-primary">
              Missing environment variables
            </p>
            <ul className="space-y-1 font-mono text-[12px] text-secondary">
              {(missingEnvVars.length > 0
                ? missingEnvVars
                : ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"]
              ).map((name) => (
                <li key={name}>• {name}</li>
              ))}
            </ul>
          </div>

          <p className="text-[12.5px] leading-relaxed text-secondary">
            Copy <code className="font-mono text-[11.5px]">.env.example</code> to{" "}
            <code className="font-mono text-[11.5px]">.env.local</code>, add your
            Supabase project URL and anon key, run the SQL migration in{" "}
            <code className="font-mono text-[11.5px]">
              supabase/migrations/20261224000001_prompt_studio_init.sql
            </code>
            , and restart the server.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex items-center justify-center px-4 sm:px-8 pt-16 pb-10">
      <section
        aria-label="Sign in"
        className="glass-panel animate-panel-reveal w-full max-w-md rounded-[26px] p-6 sm:p-7 space-y-5"
      >
        <div className="space-y-1 text-center">
          <h1 className="font-display text-[24px] font-semibold tracking-tight text-primary">
            Sign in to Prompt Studio
          </h1>
          <p className="text-[13px] text-secondary">
            Private personal workspace
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="glass-sub rounded-2xl px-3.5 py-2.5 text-[12.5px] font-medium"
            style={{
              borderColor: "var(--destructive-color)",
              color: "var(--destructive-color)",
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSignIn} className="space-y-3.5" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="auth-email"
              className="block text-[12.5px] font-medium text-secondary"
            >
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="apple-focus w-full rounded-full border bg-white/60 dark:bg-black/25 px-4 py-2 text-[14px] text-primary placeholder:text-tertiary"
              style={{ borderColor: "var(--glass-border-subtle)" }}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="auth-password"
              className="block text-[12.5px] font-medium text-secondary"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="apple-focus w-full rounded-full border bg-white/60 dark:bg-black/25 px-4 py-2 text-[14px] text-primary placeholder:text-tertiary"
              style={{ borderColor: "var(--glass-border-subtle)" }}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="apple-focus w-full mt-2 rounded-full py-2.5 text-[14px] font-medium text-white active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            style={{ backgroundColor: "var(--accent-color)" }}
          >
            {submitting ? "Signing in…" : "Sign In"}
          </button>
        </form>

        <p className="text-center text-[11.5px] text-tertiary">
          Public registration is disabled. Manage your account in Supabase Auth.
        </p>
      </section>
    </div>
  );
}
