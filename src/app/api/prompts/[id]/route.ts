import { NextResponse, type NextRequest } from "next/server";
import {
  getMissingServerSupabaseVars,
  getSupabaseAdmin,
} from "@/lib/supabase/admin";
import { formatSupabaseError } from "@/lib/supabase/errors";
import { mapSavedPromptRow, type SavedPromptRow } from "@/types/database";
import type { ClarificationAnswer } from "@/types/prompt";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  let body: {
    title?: string;
    originalInput?: string;
    generatedPrompt?: string;
    clarifications?: ClarificationAnswer[];
    isFavorite?: boolean;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const patch: Record<string, unknown> = {};
  if (typeof body.title === "string") {
    const trimmed = body.title.trim();
    if (!trimmed) {
      return NextResponse.json({ error: "Title cannot be empty." }, { status: 400 });
    }
    patch.title = trimmed.slice(0, 200);
  }
  if (typeof body.originalInput === "string") {
    patch.original_input = body.originalInput.trim().slice(0, 20000);
  }
  if (typeof body.generatedPrompt === "string") {
    patch.generated_prompt = body.generatedPrompt.trim().slice(0, 40000);
  }
  if (Array.isArray(body.clarifications)) {
    patch.clarifications = body.clarifications.length ? body.clarifications : null;
  }
  if (typeof body.isFavorite === "boolean") {
    patch.is_favorite = body.isFavorite;
  }

  const { data, error } = await admin.client
    .from("saved_prompts")
    .update(patch)
    .eq("id", id)
    .eq("user_id", admin.ownerUserId)
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: formatSupabaseError(error, "Unable to update prompt.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ prompt: mapSavedPromptRow(data as SavedPromptRow) });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  const { error } = await admin.client
    .from("saved_prompts")
    .delete()
    .eq("id", id)
    .eq("user_id", admin.ownerUserId);

  if (error) {
    return NextResponse.json(
      { error: formatSupabaseError(error, "Unable to delete prompt.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
