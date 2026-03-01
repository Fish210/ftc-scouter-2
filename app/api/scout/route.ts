// app/api/scout/route.ts
import { NextResponse } from "next/server";
import { createMatch, listMatches } from "@/app/lib/services/scouting";

/**
 * GET /api/scout
 * Optional query params:
 * - team_number
 * - match_number
 */
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const team = url.searchParams.get("team_number");
    const match = url.searchParams.get("match_number");

    const matches = await listMatches({
      team_number: team ? Number(team) : undefined,
      match_number: match ? Number(match) : undefined,
    });

    return NextResponse.json({ matches });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Failed" }, { status: 500 });
  }
}

/**
 * POST /api/scout
 * Body:
 * {
 *   match_number: number,
 *   team_number: number,
 *   auto_points?: number,
 *   teleop_points?: number,
 *   endgame_points?: number,
 *   notes?: string
 * }
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();

    const match_number = Number(body.match_number);
    const team_number = Number(body.team_number);

    if (!Number.isFinite(match_number) || !Number.isFinite(team_number)) {
      return NextResponse.json(
        { error: "match_number and team_number are required numbers" },
        { status: 400 }
      );
    }

    const row = await createMatch({
      match_number,
      team_number,
      auto_points: Number(body.auto_points ?? 0),
      teleop_points: Number(body.teleop_points ?? 0),
      endgame_points: Number(body.endgame_points ?? 0),
      notes: body.notes ? String(body.notes) : undefined,
    });

    return NextResponse.json({ match: row });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? "Failed" }, { status: 500 });
  }
}