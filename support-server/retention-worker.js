import { runRetention } from "./retention.js";

export default {
  async scheduled(controller, env) {
    try {
      const counts = await runRetention(env, {
        dryRun: env.SUPPORT_RETENTION_APPLY !== "true",
        now: controller.scheduledTime,
      });
      if (!counts.dryRun) {
        await env.SUPPORT_DB.prepare(`INSERT INTO support_retention_runs(slot, completed_at, dry_run)
          VALUES (1, ?, 0) ON CONFLICT(slot) DO UPDATE
          SET completed_at = excluded.completed_at, dry_run = 0`).bind(Date.now()).run();
      }
      console.log(JSON.stringify(counts));
    } catch {
      // Keep storage errors, case IDs and object keys out of Worker logs.
      throw new Error("Support retention failed");
    }
  },
};
