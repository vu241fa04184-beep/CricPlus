import cron from "node-cron";
import { isCricketApiConfigured } from "@/lib/cricket-api/client";
import { syncMatchesAndSchedules, syncSeriesAndStandings } from "@/lib/cricket-api/sync-service";
import { prisma } from "@/lib/prisma";

const globalForCron = globalThis as unknown as {
  cricketCronStarted?: boolean;
};

export function startCricketCronScheduler() {
  if (globalForCron.cricketCronStarted) return;
  globalForCron.cricketCronStarted = true;

  if (!isCricketApiConfigured()) {
    console.info("[CricketCron] No Cricket API key configured — automatic sync awaiting key.");
    return;
  }

  // Initial sync only if DB hasn't synced in the last 20 minutes (protects 100 req/day free quota)
  setTimeout(async () => {
    try {
      const latest = await prisma.syncLog.findFirst({
        where: { status: "SUCCESS" },
        orderBy: { completedAt: "desc" },
      });
      const stale =
        !latest || Date.now() - latest.completedAt.getTime() > 20 * 60 * 1000;
      if (stale) {
        await syncMatchesAndSchedules("full");
        await syncSeriesAndStandings();
      }
    } catch (err) {
      console.error("[CricketCron] Startup sync check failed:", err);
    }
  }, 5_000);

  // Every 15 minutes: refresh live cricket match scores & generate notifications
  cron.schedule("*/15 * * * *", async () => {
    try {
      await syncMatchesAndSchedules("live");
    } catch (err) {
      console.error("[CricketCron] Live sync failed:", err);
    }
  });

  // Every 2 hours: refresh full fixtures (today, tomorrow, upcoming) & tournament standings
  cron.schedule("0 */2 * * *", async () => {
    try {
      await syncMatchesAndSchedules("full");
      await syncSeriesAndStandings();
    } catch (err) {
      console.error("[CricketCron] Full schedule sync failed:", err);
    }
  });

  console.info("[CricketCron] Background cricket sync schedules registered (15m live, 2h full).");
}
