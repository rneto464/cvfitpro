import { Webhook } from "svix";
import { headers } from "next/headers";
import { WebhookEvent } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db/supabase";

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;

  if (!WEBHOOK_SECRET) {
    console.error("Missing CLERK_WEBHOOK_SECRET");
    return new NextResponse("Error: Missing CLERK_WEBHOOK_SECRET", {
      status: 500,
    });
  }

  const headerPayload = await headers();
  const svix_id = headerPayload.get("svix-id");
  const svix_timestamp = headerPayload.get("svix-timestamp");
  const svix_signature = headerPayload.get("svix-signature");

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new NextResponse("Error: Missing svix headers", {
      status: 400,
    });
  }

  const payload = await req.json();
  const body = JSON.stringify(payload);

  const wh = new Webhook(WEBHOOK_SECRET);

  let evt: WebhookEvent;

  try {
    evt = wh.verify(body, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    }) as WebhookEvent;
  } catch (err) {
    console.error("Error verifying webhook:", err);
    return new NextResponse("Error: Verification failed", {
      status: 400,
    });
  }

  const eventType = evt.type;

  if (eventType === "user.created") {
    const { id, email_addresses } = evt.data;
    const email = email_addresses[0]?.email_address;

    if (!email) {
      return new NextResponse("Error: No email found", { status: 400 });
    }

    // Create user in Supabase
    const { error } = await supabaseAdmin.from("users").insert({
      clerk_id: id,
      email: email,
      credits: 0,
    });

    if (error) {
      console.error("Error creating user in Supabase:", error);
      return new NextResponse("Error: Failed to create user", { status: 500 });
    }

    console.log(`User ${id} created in Supabase`);
  }

  if (eventType === "user.updated") {
    const { id, email_addresses } = evt.data;
    const email = email_addresses[0]?.email_address;

    if (!email) {
      return new NextResponse("Error: No email found", { status: 400 });
    }

    // Update user in Supabase
    const { error } = await supabaseAdmin
      .from("users")
      .update({
        email: email,
        updated_at: new Date().toISOString(),
      })
      .eq("clerk_id", id);

    if (error) {
      console.error("Error updating user in Supabase:", error);
      return new NextResponse("Error: Failed to update user", { status: 500 });
    }

    console.log(`User ${id} updated in Supabase`);
  }

  if (eventType === "user.deleted") {
    const { id } = evt.data;

    // Soft delete or keep data for legal reasons
    const { error } = await supabaseAdmin
      .from("users")
      .update({
        updated_at: new Date().toISOString(),
      })
      .eq("clerk_id", id);

    if (error) {
      console.error("Error deleting user in Supabase:", error);
      return new NextResponse("Error: Failed to delete user", { status: 500 });
    }

    console.log(`User ${id} marked as deleted in Supabase`);
  }

  return new NextResponse("", { status: 200 });
}
