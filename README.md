# Prompt Studio

Turn your rough ideas into clear, professional prompts.

Prompt Studio is a personal web application inspired by Apple’s Human Interface Guidelines. Paste vague thoughts, incomplete instructions, or a rough prompt, and generate a structured, ready-to-use prompt powered by the **RISEN** framework (**Role**, **Input**, **Steps**, **Expectation**, **Narrowing**).

## Features

- **Single Reliable Generation Flow**: Automatically applies the RISEN framework behind the scenes.
- **Intelligent Clarification**: Asks up to 3 concise clarification questions when essential details are missing, with the option to answer or skip.
- **Direct Editing & Output Actions**: Copy with confirmation, edit directly in the output panel, regenerate while preserving input and answers, save to history, or download as `.txt`.
- **Apple Notes-Inspired History & Favorites**: Local browser storage with search, favorite toggling, inline renaming, and deletion.
- **Light, Dark & System Themes**: Clean, restrained Apple-inspired UI with accessible contrast and reduced-motion support.
- **Demonstration Mode**: Preview the full workflow locally even before configuring an AI API key.

## Tech Stack

- **Framework**: Next.js (App Router) + TypeScript
- **Styling**: Tailwind CSS v4
- **AI Integration**: Server-side OpenAI-compatible Chat Completions API (`src/app/api/generate/route.ts`)
- **Persistence**: Browser `localStorage` for history and preferences

## Environment Variables

Copy `.env.example` to `.env.local` and configure your server-side AI credentials:

```bash
cp .env.example .env.local
```

```env
AI_API_KEY=your_api_key_here
AI_MODEL=gpt-4o-mini
AI_BASE_URL=https://api.openai.com/v1
```

Works with OpenAI or any OpenAI-compatible provider (OpenRouter, Groq, Together, local Ollama, etc.) by setting `AI_BASE_URL` and `AI_MODEL`. `OPENAI_API_KEY`, `OPENAI_MODEL`, and `OPENAI_BASE_URL` are also supported as fallbacks.

If no API key is configured, the app displays a setup notice and lets you enable **Demonstration Mode** in Settings.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Testing

Run the unit tests for RISEN prompt generation and saved history:

```bash
npm test
```

## Production Build

```bash
npm run build
npm start
```

## Deployment

Prompt Studio is ready to deploy on **Vercel** or any Node.js hosting platform:

1. Push the repository to GitHub.
2. Import the project in Vercel (or your preferred host).
3. Add `AI_API_KEY`, `AI_MODEL`, and `AI_BASE_URL` in your hosting provider’s environment variable settings.
4. Deploy using the default Next.js build command (`npm run build`).
