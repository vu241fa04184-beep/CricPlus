import { NextResponse } from "next/server";
import { syncPlayerDetails } from "@/lib/cricket-api/sync-service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const player = await syncPlayerDetails(id);

  if (!player) {
    return NextResponse.json({ error: "Player not found" }, { status: 404 });
  }

  return NextResponse.json({ player });
}
