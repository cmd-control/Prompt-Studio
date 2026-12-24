import { NextResponse } from "next/server";
import { DEFAULT_SETTINGS } from "@/lib/storage";
import {
  getMissingServerSupabaseVars,
  getSupabaseAdmin,
} from "@/lib/supabase/admin";
import { formatSupabaseError } from "@/lib/supabase/errors";
import { mapUserSettingsRow, type UserSettingsRow } from "@/types/database";
import type { AppSettings, ThemePreference } from "@/types/prompt";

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
    .from("user_settings")
    .select("*")
    .eq("user_id", admin.ownerUserId)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: formatSupabaseError(error, "Unable to load settings.") },
      { status: 500 }
    );
  }

  return NextResponse.json({
    settings: data ? mapUserSettingsRow(data as UserSettingsRow) : DEFAULT_SETTINGS,
  });
}

export async function PUT(request: Request) {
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

  let body: Partial<AppSettings>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const theme: ThemePreference =
    body.theme === "light" || body.theme === "dark" || body.theme === "system"
      ? body.theme
      : "light";

  const { data, error } = await admin.client
    .from("user_settings")
    .upsert(
      {
        user_id: admin.ownerUserId,
        theme,
        demo_mode: Boolean(body.demoMode),
        display_name: (body.displayName ?? "Ayush").slice(0, 100),
      },
      { onConflict: "user_id" }
    )
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: formatSupabaseError(error, "Unable to save settings.") },
      { status: 500 }
    );
  }

  return NextResponse.json({ settings: mapUserSettingsRow(data as UserSettingsRow) });
}
