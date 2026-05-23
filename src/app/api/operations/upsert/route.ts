import { type NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../../../supabase/server";
import { upsertOperationSchema } from "@/lib/validations/operation.schema";
import type { ApiResponse } from "@/types/app.types";

/**
 * POST /api/operations/upsert
 * Creates or updates the daily status for a schedule on a specific date.
 * Keyed by (schedule_id, operation_date).
 */
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse>> {
  const supabase = await createSupabaseServerClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = upsertOperationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error:   "Validation failed",
        message: parsed.error.errors.map((e) => e.message).join(", "),
      },
      { status: 422 }
    );
  }

  const { schedule_id, sitio_id, operation_date, status, notes } = parsed.data;
  const requiresNotes = status === "Delayed" || status === "Cancelled";

  const { data, error } = await supabase
    .from("daily_operations")
    .upsert(
      {
        schedule_id,
        sitio_id,
        operation_date,
        status,
        notes: requiresNotes ? (notes ?? null) : null,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "schedule_id,operation_date" }
    )
    .select("id, schedule_id, status, notes, operation_date, updated_at")
    .single();

  if (error) {
    console.error("[POST /api/operations/upsert]", error);
    return NextResponse.json(
      { success: false, error: error.message ?? "Failed to save status" },
      { status: 500 }
    );
  }

  return NextResponse.json(
    { success: true, data, message: "Route status saved." },
    { status: 200 }
  );
}
