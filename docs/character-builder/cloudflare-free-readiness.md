# Cloudflare $0 readiness and multiplayer measurement — version 30

**Result:** local package and size checks pass; multiplayer polling is substantially cheaper. Cloudflare hosting spend remains $0: no resources created, no plan/billing changes, no uploads or deployment. Runtime/account approval is still unverified, so this is not a claim that the complete app is already certified for Workers Free.

## Current limits checked against official documentation

Verified October 23, 2026:

| Resource | Workers/D1 Free limit | Local result |
| --- | --- | --- |
| Dynamic Worker requests | 100,000/day, account-wide | Measured forecasts below; reserve other traffic. |
| Worker bundle | 64 MiB uncompressed | Wrangler dry run: 1,415.12 KiB (about 1.38 MiB); gzip 353.95 KiB. |
| Static files | 20,000; 25 MiB each | 24 files; largest 530,353 bytes; client assets about 2 MiB total. |
| D1 database | 500 MB per DB; 5 GB total account | Existing small-room schema; no remote database allocated. Monitor accumulated closed rooms. |
| D1 operations | 5 million rows read/day; 100,000 rows written/day | Real local row metadata measured below. |
| Queries per request | 50 | Maximum 3 observed in measured room scenarios. |
| CPU / memory / startup | 10 ms CPU; 128 MB isolate; 1-second startup | Not certified by local validation. Real Cloudflare validation remains required. |

Sources: [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), [D1 limits](https://developers.cloudflare.com/d1/platform/limits/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [Static Assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). Static asset serving is free/unlimited when it bypasses the Worker; this config uses asset-first defaults rather than forcing all assets through the Worker.

## Measured multiplayer usage

`scripts/measure-cloudflare-free.mjs` runs production room handlers against actual ephemeral Miniflare D1. It records `meta.rows_read` and `meta.rows_written` for every query, including presence writes. Only the DB binding, clock and card RNG are adapted for the local benchmark. The final idle windows are 120 virtual seconds; extrapolations are not real hour-long browser runs. Initial exploratory longer windows agreed, but one exploratory emulator transport run failed; only the successful final run is used in the saved evidence.

Requests below are API requests to the Worker, not SQL statements:

| Scenario | Before / 2 min | After / 2 min | Reduction | After / table-hour, projected |
| --- | ---: | ---: | ---: | ---: |
| Duo lobby (2 humans) | 200 | 48 | 76% | 1,440 |
| Four-human lobby | 400 | 96 | 76% | 2,880 |
| Duo active phase, no moves | 200 | 90 | 55% | 2,700 |
| Four-human active phase, no moves | 400 | 210 | 47.5% | 6,300 |

For the final four-human active-phase window, D1 recorded 630 rows read and 28 written. A separate deterministic complete four-human match finished 8 hands at 109–18, using 187 actions plus 187 actor refreshes: 374 requests, 1,115 rows read, 262 rows written, and at most 3 queries per request. Largest public response was 12,225 bytes. Setup and joining are excluded from these steady-state/match totals and need reserve budget.

Local Node process CPU samples are included only as diagnostic evidence. They include Node/RPC overhead and omit Cloudflare edge execution; they cannot be compared directly to the 10 ms Worker limit. Network wait and edge startup/concurrency are not modelled.

## Budget for an initial free beta

Reserve 20,000 of the account's 100,000 daily requests for home loads, setup, retries and other traffic. Four-human polling projects to 6,300 requests/table-hour. Conservatively adding the measured actor-refresh/action cadence adds 3,600/hour (some overlap with polling), giving 9,900/hour.

A cautious starting budget is **6 total four-person table-hours per day across all tables**, e.g. three tables playing two hours each: approximately 59,400 dynamic requests before reserve. This is not six tables running all day, a guaranteed capacity or an enforced admission limit. Any unrelated account usage or abusive traffic reduces available capacity. D1 reads/writes in this model have more headroom than the Worker request quota. CPU/memory must still pass remote validation.

Remaining on the actual Free plan is the spending safeguard: hitting quotas can interrupt the service instead of providing paid capacity. No paid plan was activated, and no promise is made that a deployment to an already-paid account would cost $0.

## Changes prepared and tested

- Adaptive polling: 2 seconds while waiting for a move, 4 on own turn, 5 in lobby/results; no recurring polls for closed tables or hidden documents. Visibility return triggers an immediate check. Timers wait until responses finish and avoid overlapping checks.
- A standalone Worker entry sanitizes untrusted Sites identity headers and closes owner/admin/sign-in routes. Room bearer sessions are preserved. The original Sites entry and owner access remain unchanged.
- `scripts/prepare-cloudflare-free.mjs` creates a separate ignored compiled package with static assets, one placeholder D1 binding and the existing migration paths. No R2/KV/cron/paid service or persisted logs enabled.
- Wrangler dry run succeeded without uploading. Account check returned unauthenticated.
- Normal browser UI loaded the standalone home and created/closed a real local D1 duo lobby. After closing, room GET count stayed at 5 across the independent checks: no recurring closed-room polling.
- Actual HTTP requests with forged owner identity were rejected on `/admin`, `/api/admin/stats`, `/character-builder`, encoded `/admin`, and sign-in, all HTTP 503/private no-store. Unit coverage also verifies identity stripping preserves room authorization.
- 119 tests passed, types passed, both standalone and restored Sites production builds passed. Owned preview servers stopped; synthetic current seat session exited normally. Remembered synthetic per-room seat token remains scoped to the loopback origin.

## Deliverables and exact blockers

Source instructions: `cloudflare/README.md`. Machine evidence: `cloudflare-free-{usage,budget,artifact-audit,browser-smoke}.json` and `cloudflare-free-validation.txt`.

Standalone ZIP: `/private/tmp/domino-cloudflare-free-ready.zip`, 1,594,950 bytes; SHA-256 `67497f50c6a70dd54f24e73eabdcc311ae26c2795b91f6206c1f3b8d768516d2`. It contains no credentials or real remote database ID. The normal Sites source version is saved separately; this ZIP is not deployed.

1. **Cloudflare account:** not authenticated; actual Free plan, remaining shared quotas and real D1 binding are unverified. No account or database was created.
2. **Runtime limits:** edge CPU, startup and concurrent memory have not been tested. Local success/dry run cannot certify them; no remote upload was authorized.
3. **Private tools:** standalone owner authentication is intentionally not implemented. Use the existing Sites host for the editor/dashboard until trusted access is configured.
4. **Data migration:** the standalone target does not inherit the current Sites production D1. Migration/backups and hosted continuity need a separately authorized step.
5. **Storage/traffic operations:** accumulated old rooms need monitoring and an agreed cleanup policy. The usage budget is documented, not automatically enforced; no destructive retention job was added.
