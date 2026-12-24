# Prompt Studio

A personal AI prompt-writing workspace that transforms rough ideas into clear, ready-to-use prompts using the RISEN framework internally (without framework headings), powered by Google Gemini and synced with Supabase Postgres.

## Features

- **Direct Gemini Generation**: Applies the RISEN framework internally via server-side `@google/genai` without outputting `Role`/`Input`/`Steps`/`Expectation`/`Narrowing` headings.
- **No-Login Personal Cloud Sync**: History, favorites, and settings sync directly to your Supabase tables via server-only API routes (`/api/prompts`, `/api/prompts/[id]`, `/api/settings`) scoped to `PROMPT_STUDIO_OWNER_USER_ID`.
- **Responsive Frosted-Glass Interface**: Crisp QHD lake-and-mountain hero with depth cutout, knockout-pill editorial typography, floating circular navigation (side on desktop, bottom on mobile), dark mode by default, and light/system options in Settings.
- **Explicit Demonstration Mode**: Local rule-based generation runs only when explicitly toggled on in Settings. Normal mode surfaces real Gemini errors without silent fallback.

## Environment Variables

Copy `.env.example` to `.env.local` for local development (never commit `.env.local`):

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
PROMPT_STUDIO_OWNER_USER_ID=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
```

- `NEXT_PUBLIC_SUPABASE_URL`: **Supabase Dashboard → Project Settings → API → Project URL**
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: **Supabase Dashboard → Project Settings → API → anon / publishable key**
- `SUPABASE_SERVICE_ROLE_KEY`: **Supabase Dashboard → Project Settings → API → `service_role` (secret key)** — server-only
- `PROMPT_STUDIO_OWNER_USER_ID`: UUID of your user in **Supabase Dashboard → Authentication → Users** — server-only
- `GEMINI_API_KEY`: Free-tier API key from [Google AI Studio](https://aistudio.google.com/) — server-only
- `GEMINI_MODEL`: Defaults to `gemini-3.5-flash-lite`

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` (or `http://<your-lan-ip>:3000` on your phone; `next.config.ts` automatically configures `allowedDevOrigins` for LAN dev testing).

## Checks & Production Build

```bash
npm test
npm run lint
npm run build
npm start
```

## Deploy to Vercel

1. Push this repository to GitHub (`.env.local` is ignored by Git).
2. In [Vercel](https://vercel.com/new), import **`Prompt-Studio`**.
3. Keep the default Framework Preset (**Next.js**), Build Command (`npm run build`), and Output Directory (default).
4. Under **Settings → Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `PROMPT_STUDIO_OWNER_USER_ID`
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (e.g. `gemini-3.5-flash-lite`)
5. Click **Deploy**.

> **Note on Auth & Privacy:** Because login is disabled for single-user convenience, anyone who knows your live Vercel URL can access the app's API routes (`/api/generate`, `/api/prompts`, `/api/settings`). If you deploy publicly, consider keeping the URL private, enabling Vercel Deployment Protection / Password Protection, or re-enabling the Supabase Auth sign-in flow.

## Database Migrations

SQL migrations live in [`supabase/migrations/`](supabase/migrations/):
- `20261224000001_prompt_studio_init.sql` — creates `public.saved_prompts`, `public.user_settings`, indexes, `set_updated_at()` trigger, and RLS policies.
- `20261224000002_grant_table_privileges.sql` — grants CRUD privileges to `authenticated` (with RLS enforced).

## Troubleshooting

- **"Supabase server sync is not configured"**: Confirm `SUPABASE_SERVICE_ROLE_KEY` and `PROMPT_STUDIO_OWNER_USER_ID` are set in `.env.local` or Vercel Environment Variables.
- **Gemini `503` / high demand**: Free-tier Gemini occasionally returns transient `503 UNAVAILABLE` spikes; `/api/generate` retries once automatically and displays a clear error if it persists.
- **Mobile buttons unresponsive on Wi-Fi dev server**: Restart `npm run dev` so `allowedDevOrigins` picks up your current LAN IP.
