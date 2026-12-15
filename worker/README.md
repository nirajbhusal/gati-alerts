# Gati Worker

Two routes in one Worker: Ask Gati (`/ask`) and the no-account report intake (`/report`).

## Ask Gati

POST `/ask` with `{"q": "..."}` returns `{answer, citations:[{id,title,title_ne,agency,trust,url,time}], model, data_time}`.
The Worker fetches Gati's live JSON, gives Claude a numbered list of official items, and maps the ids Claude cites back to real links, so citations cannot be invented.

## Deploy once
1. `cd worker && npx wrangler login` (or set CLOUDFLARE_API_TOKEN with the "Edit Cloudflare Workers" template plus Workers KV Storage: Edit).
2. `npx wrangler kv namespace create GATI_ASK_KV` and paste the id into `wrangler.toml`.
3. `npx wrangler secret put ANTHROPIC_API_KEY` (paste the key; it is never in the repo or the site).
4. `npx wrangler deploy` and note the URL, for example `https://gati-ask.<account>.workers.dev`.
5. Put `https://gati-ask.<account>.workers.dev/ask` in `data/ask-config.json` "worker" and publish the site.

Or copy worker/deploy-ask-worker.yml.example to .github/workflows/deploy-ask-worker.yml (needs a push with workflow scope) and run the manual Action "Deploy Ask Gati Worker" with repo secrets CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID, ANTHROPIC_API_KEY (steps 2 and 5 still needed once).

## Settings (wrangler.toml [vars])
MODEL (default claude-haiku-5-5), MAX_TOKENS, ALLOWED_ORIGINS, MAX_QUESTION_CHARS, PER_IP_PER_MIN, PER_IP_PER_DAY, DAILY_CAP.

## Report intake (send without a GitHub account)

POST `/report` with the form fields creates a public GitHub issue labelled `reported` and `citizen-report`, in the same
layout as the issue form, and returns `{ok, number, url, photo}`. It is off (503) until `GITHUB_TOKEN` is set.

What it does to protect people:
- Takes no name, phone or email. Phone numbers, emails and links typed into the text are removed, and `@` cannot notify anyone.
- Rounds GPS to 4 decimals. Limits each IP to 3 reports an hour and 10 a day, with a daily cap for the whole site.
- A hidden field and a minimum fill time stop simple bots. Cloudflare Turnstile is optional.
- A photo is never published. The browser re-draws it, the Worker strips all JPEG metadata again, and it is kept in KV for
  30 days for moderators only.

Set up once:
1. Create a fine-grained GitHub token for this repository only, with **Issues: Read and write** and nothing else.
   `npx wrangler secret put GITHUB_TOKEN`.
2. `npx wrangler secret put MOD_TOKEN` (a long random string, 16+ characters) so moderators can fetch held photos:
   `curl -H "Authorization: Bearer <MOD_TOKEN>" https://gati-ask.<account>.workers.dev/report/photo/<issue number> -o photo.jpg`.
3. `npx wrangler deploy`.
4. Put `https://gati-ask.<account>.workers.dev/report` in `data/report-config.json` "worker" and publish the site.
5. Optional: create a Turnstile widget, `npx wrangler secret put TURNSTILE_SECRET`, and put the site key in
   `data/report-config.json` "turnstileSiteKey". This loads one Cloudflare script on the report page only.

Settings: REPORT_REPO, REPORT_PER_IP_PER_HOUR, REPORT_PER_IP_PER_DAY, REPORT_DAILY_CAP, PHOTO_KEEP_DAYS.

Because these issues are public as soon as they are created, watch the first days closely and lower the limits or
turn on Turnstile if the route is abused. Removing the URL from `data/report-config.json` switches it off on the site.

## Clock for the data jobs (off until the token is set)
`src/clock.js`: GitHub's own scheduler starts Gati's jobs hours late or not at all. From 8 to 15 Dec 2026 the hourly
river job ran 11 times in a week. A Cloudflare Cron Trigger calls the Worker every 30 minutes (`[triggers]` in
`wrangler.toml`) and it starts the jobs that are due: flights and broadcast every 30 minutes, river levels every hour,
the source poll and the DHM watch every 2 hours. The schedules inside the workflow files stay as a fallback, so a job
can run twice in one period; each job is safe to run twice.

Set up once:
1. Create a fine-grained GitHub token for this repository only, with **Actions: Read and write** and nothing else.
   Keep it apart from the report token, which has Issues only.
2. `npx wrangler secret put CLOCK_TOKEN`, then `npx wrangler deploy`.
3. After the next half hour, the Actions tab shows runs marked "workflow_dispatch". The last result is also kept for
   a week in KV under `clock:last` (job names and status codes only; 204 means started).

To stop it, delete the secret (`npx wrangler secret delete CLOCK_TOKEN`). Without the token the trigger does nothing.
Settings: CLOCK_REPO (default REPORT_REPO), CLOCK_REF (default main).

## Live citizen reports (off until switched on)
`src/live.js`: a person at a hazard sends its kind from where they are; it shows at once, marked as reported and not
confirmed, and people who pass answer "still there" or "not there". No text, photo, name or number is taken, and the
place is rounded to about 100 m. A report clears on its own (a traffic jam after 1 hour, roads and accidents 2, fire 3,
flood 6) unless people keep confirming it, and two "not there" answers that outnumber the "still there" ones remove it.
The kinds are road blocked, one lane only, landslide, accident, flood, fire and traffic jam.

The site shows them in a box on `report/`, `reports/`, `map/` and, for jams, accidents and blocked roads in the
Kathmandu Valley, on the traffic board (`traffic/`), which also marks its places with the reports close to them.

It is off in two places, and nothing shows until both are on:
1. The Worker. `LIVE_REPORTS = "on"` is set in `wrangler.toml` (since 14 Dec 2026). Run `npx wrangler secret put LIVE_SALT` (a long random
   string; it salts the hash that stops double votes) and, if it is not set yet, `npx wrangler secret put MOD_TOKEN`,
   then `npx wrangler deploy`. A deploy is needed even where the routes are already live, so the Worker knows the
   traffic jam kind.
2. The site. Set `"live"` in `data/report-config.json` to the Worker's base address, for example
   `https://gati-ask.<account>.workers.dev`, and push. Do this after the deploy: with the address set and the Worker
   not answering, the box says the reports could not be read.

To take a false report down: `curl -X POST <worker>/live/pull -H "Authorization: Bearer <MOD_TOKEN>" -d '{"id":"<report id>"}'`.
To switch the whole thing off again, empty `"live"` in `data/report-config.json` and push; set `LIVE_REPORTS = "off"`
and deploy to stop the Worker taking reports as well. Reports are public the moment they are sent, so watch the first
days closely.

## Test
`cd worker && npm test` (node:test; Claude, GitHub and data fetches mocked).

## Page totals and one-tap feedback

`src/pulse.js` adds three routes to this Worker. They need only the `KV` binding that is already there.

- `POST /hit {p, e?}`: a page view, or one of the named events (`district_set`, `route_check`, `more_open`, `share`), added to today's totals.
- `POST /fb {p, v, note?}`: `useful`, `unclear` or `wrong` for a page, with an optional note (scrubbed of phone numbers, emails and links, 200 characters at most).
- `GET /stats?days=14`: totals per day, public. Notes are returned only with `Authorization: Bearer <STATS_TOKEN>`; set it with `npx wrangler secret put STATS_TOKEN`.

Nothing about the visitor is stored: no IP address, cookie, identifier, user agent or referrer. Alert pages are counted as `/alerts/*`.
Hits are gathered in memory and written in batches (25 hits or two minutes) to stay inside the free KV write allowance, so totals are approximate.
The site starts sending as soon as the deployed Worker answers `/hit` with 204; until then it sends one request per session and shows no feedback row.

