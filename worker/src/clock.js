/* Clock for the data jobs.
   GitHub's own scheduler starts Gati's jobs hours late or not at all: from 8 to 15 Dec 2026 the hourly river job
   ran 11 times in a week, about once every 15 hours. A Cloudflare Cron Trigger (wrangler.toml [triggers]) calls
   this every 30 minutes instead, and it starts each job that is due through GitHub's "run workflow" API.
   Off until the CLOCK_TOKEN secret is set: a fine-grained GitHub token for this repository only, with
   Actions: Read and write and nothing else. The schedules inside the workflow files stay as a fallback. */

/* file: the workflow to start. every: minutes between starts (a multiple of 30). inputs: sent with the start.
   poll.yml polls every source when it is started by hand; "all: false" keeps it to the sources that are due. */
export const JOBS = [
  { file: "flights.yml", every: 30 },
  { file: "broadcast.yml", every: 30 },
  { file: "rivers.yml", every: 60 },
  { file: "poll.yml", every: 120, inputs: { all: "false" } },
  { file: "dhm-watch.yml", every: 120 },
];
const TICK = 30 * 60000;

/* The jobs to start at this tick: a job is due on the first tick of each of its periods. */
export function due(ms) {
  const slot = Math.floor(ms / TICK);
  return JOBS.filter((j) => slot % Math.max(1, Math.round(j.every / 30)) === 0);
}

/* Start the due jobs. One job failing to start never stops the others. The last result is kept in KV for a week
   under "clock:last" (job names and HTTP status codes only), so it is easy to see whether the clock is working. */
export async function tick(env, ms = Date.now(), fetcher = fetch) {
  const token = String(env.CLOCK_TOKEN || "").trim();
  if (!token) return { ok: false, reason: "not_configured", started: [] };
  const repo = env.CLOCK_REPO || env.REPORT_REPO || "nirajbhusal/gati-alerts", ref = env.CLOCK_REF || "main";
  const started = await Promise.all(due(ms).map(async (j) => {
    try {
      const r = await fetcher(`https://api.github.com/repos/${repo}/actions/workflows/${j.file}/dispatches`, {
        method: "POST",
        headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "gati-clock", "Content-Type": "application/json" },
        body: JSON.stringify({ ref, ...(j.inputs ? { inputs: j.inputs } : {}) }),
      });
      return { file: j.file, status: r.status };
    } catch (e) { return { file: j.file, status: 0 }; }
  }));
  const out = { ok: started.every((s) => s.status === 204), at: new Date(ms).toISOString(), started };
  if (env.KV) { try { await env.KV.put("clock:last", JSON.stringify(out), { expirationTtl: 7 * 86400 }); } catch (e) {} }
  return out;
}
