import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db/supabase";

export async function GET() {
  const checks = {
    server: true,
    supabase: false,
    storage: false,
  };

  try {
    // Test Supabase connection
    const { error } = await supabaseAdmin
      .from("users")
      .select("id")
      .limit(1);

    checks.supabase = !error;

    // Test Storage
    const { data: buckets, error: storageError } =
      await supabaseAdmin.storage.listBuckets();

    checks.storage = !storageError && buckets !== null;

    const allHealthy = Object.values(checks).every((check) => check === true);

    return NextResponse.json(
      {
        status: allHealthy ? "healthy" : "unhealthy",
        checks,
        timestamp: new Date().toISOString(),
      },
      { status: allHealthy ? 200 : 503 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        checks,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}
