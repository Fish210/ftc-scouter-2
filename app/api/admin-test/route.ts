import { supabaseAdmin } from "@/app/lib/supabase/admin";
import { NextResponse } from "next/server";

export async function GET() {
  const { data, error } = await supabaseAdmin()
    .from("orgs")
    .select("*");

  return NextResponse.json({ data, error });
}
