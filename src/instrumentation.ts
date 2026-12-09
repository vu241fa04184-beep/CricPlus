export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startCricketCronScheduler } = await import("@/lib/cron");
    startCricketCronScheduler();
  }
}
