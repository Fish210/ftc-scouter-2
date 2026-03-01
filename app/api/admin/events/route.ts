// app/api/admin/events/route.ts
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/app/lib/auth/apiGuard";
import { listEvents, createEvent } from "@/app/lib/services/events";

export async function GET(req: Request) {
  const blocked = await requireAdminApi(req);
  if (blocked) return blocked;

  try {
    const events = await listEvents();
    return NextResponse.json({ events });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Failed to list events" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const blocked = await requireAdminApi(req);
  if (blocked) return blocked;

  try {
    const body = await req.json();

    const name = body?.name ? String(body.name) : "";
    if (!name.trim()) {
      return NextResponse.json({ error: "name required" }, { status: 400 });
    }

    const event = await createEvent({
      name,
      season: body?.season ? String(body.season) : undefined,
      starts_on: body?.starts_on ? String(body.starts_on) : undefined,
    });

    return NextResponse.json({ event });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Failed to create event" }, { status: 500 });
  }
}