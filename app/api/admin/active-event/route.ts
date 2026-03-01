import { NextResponse } from "next/server";
import { requireAdminApi } from "@/app/lib/auth/requireAdminApi";
import { getActiveEventId, setActiveEventId } from "@/app/lib/services/events";

export async function GET(req: Request) {
  const blocked = await requireAdminApi(req);
  if (blocked) return blocked;

  try {
    const activeEventId = await getActiveEventId();
    return NextResponse.json({ activeEventId });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const blocked = await requireAdminApi(req);
  if (blocked) return blocked;

  try {
    const body = await req.json();
    const event_id = body?.event_id ?? null; // allow null to clear
    await setActiveEventId(event_id);
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? "Failed" }, { status: 500 });
  }
}