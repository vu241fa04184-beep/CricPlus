import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { syncMatchesAndSchedules, syncSeriesAndStandings } from "@/lib/cricket-api/sync-service";

async function isAuthorized(req: Request): Promise<boolean> {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization");
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }
  const user = await getCurrentUser();
  return Boolean(user);
}

export async function GET(req: Request) {
  if (!(await isAuthorized(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("mode") === "full" ? "full" : "live";

  const matchSync = await syncMatchesAndSchedules(mode);
  const seriesSync = mode === "full" ? await syncSeriesAndStandings() : null;

  return NextResponse.json({
    matchSync,
    seriesSync,
  });
}

export async function POST(req: Request) {
  return GET(req);
}
