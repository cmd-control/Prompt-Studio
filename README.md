# Prompt Studio

A personal AI prompt-writing workspace that transforms rough ideas into polished, ready-to-use prompts using the RISEN framework internally, powered by Google Gemini and backed by Supabase Auth + Postgres.

## Features

- **Direct Gemini Generation**: Applies the RISEN framework internally without outputting framework headings.
- **Private Cloud Workspace (Supabase Auth + Postgres)**: Email/password sign-in, session refresh via Next.js 16 `proxy.ts`, and Row Level Security (`auth.uid()`) on all user tables.
- **History, Favorites & Synced Settings**: Save, edit, rename, search, bookmark, and delete prompts in Supabase. Theme, Display Name, and Demonstration Mode sync per user.
- **Safe One-Time Local Import**: Detects existing prompts in browser `localStorage`, asks for confirmation, imports idempotently using `client_import_id`, and clears local storage only after Supabase confirms success.
- **Atmospheric Glass Interface**: Full-viewport HD mountain hero, frosted-glass workspace panels, floating circular navigation, and light/dark/system themes.
- **Explicit Demonstration Mode**: Local rule-based generation runs only when explicitly toggled on in Settings. Normal mode surfaces real Gemini errors without silent fallback.

## Tech Stack

- **Framework**: Next.js 16 (App Router + `proxy.ts`) + TypeScript
- **Styling**: Tailwind CSS v4
- **Auth & Database**: `@supabase/supabase-js` + `@supabase/ssr` (Postgres + RLS)
- **AI Integration**: Server-side `@google/genai` (Gemini Developer API)

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your values (never commit `.env.local`):

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
```

- `NEXT_PUBLIC_SUPABASE_URL`: Found in **Supabase Dashboard → Project Settings → API → Project URL**.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Found in **Supabase Dashboard → Project Settings → API → anon / public key** (or Publishable key).
- `SUPABASE_SERVICE_ROLE_KEY`: Server-only key (optional for routine app usage; normal reads/writes use the authenticated user's session + RLS). **Never expose this to the browser.**
- `GEMINI_API_KEY`: Free-tier API key from [Google AI Studio](https://aistudio.google.com/). **Server-side only.**
- `GEMINI_MODEL`: Defaults to `gemini-3.5-flash-lite`.

## Supabase Setup

### 1. Create a Supabase Project

1. Sign in to [Supabase](https://supabase.com/) and create a new project.
2. Wait for the database to finish provisioning.
3. Copy your **Project URL** and **anon/public key** into `.env.local`.

### 2. Apply the SQL Migration

Migration file: [`supabase/migrations/20261224000001_prompt_studio_init.sql`](supabase/migrations/20261224000001_prompt_studio_init.sql)

**Option A — Supabase SQL Editor (quickest):**
1. Open **Supabase Dashboard → SQL Editor → New query**.
2. Paste the contents of `supabase/migrations/20261224000001_prompt_studio_init.sql`.
3. Click **Run**.

**Option B — Supabase CLI:**
```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

The migration creates:
- `public.saved_prompts` (with indexes for recent prompts, favorites, and idempotent `client_import_id`)
- `public.user_settings`
- `public.set_updated_at()` trigger on both tables
- Row Level Security policies (`select`, `insert`, `update`, `delete`) scoped to `(select auth.uid()) = user_id`

### 3. Configure Authentication (Personal Single-User Setup)

Prompt Studio uses **Email + Password** authentication because it is simple, instant, and works reliably for a private single-user app without configuring custom SMTP.

1. Open **Supabase Dashboard → Authentication → Providers → Email** and ensure **Email** is enabled.
2. Disable public sign-ups in **Authentication → Sign In / Providers** (**Allow new users to sign up** → OFF) so only your account can access the workspace.
3. Create your personal user in **Authentication → Users → Add user → Create new user**:
   - Enter your email and a strong password.
   - Check **Auto Confirm User**.

### 4. Configure Redirect URLs

In **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL**: `http://localhost:3000` (or your production domain after deploying)
- **Additional Redirect URLs**:
  - `http://localhost:3000/auth/callback`
  - `https://<your-production-domain>/auth/callback`

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with the user you created in Supabase.

## One-Time Local Data Import

If you previously saved prompts in browser `localStorage` (`prompt-studio-history-v1`):
1. Sign in to your Supabase account.
2. A banner will show how many local prompts were detected and ask for confirmation.
3. Click **Import** to upload them under your authenticated user ID (preserving favorites and timestamps).
4. Retries are safe and avoid duplicates via `client_import_id`.
5. Local storage is cleared **only** after Supabase confirms the import succeeded. If an error occurs, local data stays intact.

## Testing & Production Build

```bash
npm test
npm run lint
npm run build
npm start
```

## Deployment

When deploying to Vercel (or another Node.js host):
1. Push the repository to GitHub (`.env.local` is ignored by Git).
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`, and `GEMINI_MODEL` in the host's environment variables.
3. Update **Site URL** and **Additional Redirect URLs** in Supabase Auth to include your deployed URL and `/auth/callback`.

## Troubleshooting

- **"Connect Supabase" screen appears**: `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` is missing in `.env.local` (restart the server after editing).
- **"Database tables are not set up yet"**: Run `supabase/migrations/20261224000001_prompt_studio_init.sql` in Supabase SQL Editor.
- **"Your session is missing or expired"**: Sign out and sign back in; `/api/generate` requires an authenticated Supabase session.
- **"Incorrect email or password"**: Confirm the user exists and is auto-confirmed in **Authentication → Users**.
- **Gemini 503 / high demand**: Free-tier Gemini occasionally experiences brief spikes; Prompt Studio automatically retries once and shows a clear error if it persists.
