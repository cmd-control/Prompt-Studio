import { NextResponse } from "next/server";
import { derivePromptTitle } from "@/lib/storage";
import {
  getMissingServerSupabaseVars,
  getSupabaseAdmin,
} from "@/lib/supabase/admin";
import { formatSupabaseError } from "@/lib/supabase/errors";
import { mapSavedPromptRow, type SavedPromptRow } from "@/types/database";
import type { ClarificationAnswer } from "@/types/prompt";

export async function GET() {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      {
        error: `Supabase server sync is not configured yet. Missing: ${getMissingServerSupabaseVars().join(", ")}.`,
        code: "SUPABASE_ADMIN_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const { data, error } = await admin.client
    .from("saved_prompts")
    .select("*")
    .eq("user_id", admin.ownerUserId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: formatSupabaseError(error, "Unable to load saved prompts.") },
      { status: 500 }
    );
  }

  return NextResponse.json({
    prompts: ((data ?? []) as SavedPromptRow[]).map(mapSavedPromptRow),
  });
}

export async function POST(request: Request) {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      {
        error: `Supabase server sync is not configured yet. Missing: ${getMissingServerSupabaseVars().join(", ")}.`,
        code: "SUPABASE_ADMIN_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: {
    title?: string;
    originalInput?: string;
    generatedPrompt?: string;
    clarifications?: ClarificationAnswer[];
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const originalInput = (body.originalInput ?? "").trim();
  const generatedPrompt = (body.generatedPrompt ?? "").trim();
  if (!originalInput || !generatedPrompt) {
    return NextResponse.json(
      { error: "Prompt content cannot be empty." },
      { status: 400 }
    );
  }

  const title = (body.title?.trim() || derivePromptTitle(originalInput)).slice(0, 200);

  const { data, error } = await admin.client
    .from("saved_prompts")
    .insert({
      user_id: admin.ownerUserId,
      title,
      original_input: originalInput.slice(0, 20000),
      generated_prompt: generatedPrompt.slice(0, 40000),
      clarifications: body.clarifications?.length ? body.clarifications : null,
      is_favorite: false,
    })
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: formatSupabaseError(error, "Unable to save prompt.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ prompt: mapSavedPromptRow(data as SavedPromptRow) });
}

export async function DELETE() {
  const admin = getSupabaseAdmin();
  if (!admin) {
    return NextResponse.json(
      {
        error: `Supabase server sync is not configured yet. Missing: ${getMissingServerSupabaseVars().join(", ")}.`,
        code: "SUPABASE_ADMIN_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const { error } = await admin.client
    .from("saved_prompts")
    .delete()
    .eq("user_id", admin.ownerUserId);

  if (error) {
    return NextResponse.json(
      { error: formatSupabaseError(error, "Unable to clear saved prompts.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
