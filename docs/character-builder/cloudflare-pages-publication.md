# Cloudflare Pages publication preparation — version 31

The user authorized publication to Pages after the earlier hold. Cloudflare CLI was checked and is unauthenticated. The first official OAuth login attempt expired without authorization. No cloud project, database, deployment or billing change was made.

## Completed

- Converted the independently built public-game Worker from version 30 into Pages advanced mode: `public/_worker.js/index.js`, application/server modules, static assets and `_routes.json`.
- Static files bypass Functions; static fallback also forwards through Pages' `ASSETS` binding.
- Preserved closed owner/admin routes and header sanitization for the standalone host.
- Preserved D1 binding `DB`; real remote database UUID is still missing. Existing SQL migrations accompany the package.
- Fixed the copied SSR environment's module back-reference after wrapping its root entry for Pages.
- Pages requires staging outside this checkout to avoid its automatic `.wrangler/deploy/config.json` redirect. Its config must be discovered as the staging root's `wrangler.json`; Pages rejects arbitrary custom config paths in the installed CLI.
- Started actual `wrangler pages dev` with D1 local, and verified home, courtyard/sprite images, favicon, forged owner-route denial, and real API create/close of a synthetic room.
- Ran the converter again into a clean second folder and compared every generated file byte-for-byte. It matched the tested folder.

Source command: `node scripts/prepare-cloudflare-pages.mjs /absolute/new/staging/folder`. Rebuild `.cloudflare-free` first if application code has changed. Then run Pages commands from that staging directory. The source script never logs in, creates resources or deploys.

Staged artifact: `/private/tmp/domino-pages-ready-v31-verified`.
Downloadable package: `/private/tmp/domino-cloudflare-pages-ready.zip`.
Local validation evidence: `cloudflare-pages-validation.json`.

## Required to finish publication

1. The human must complete the official Cloudflare OAuth authorization. Requested scopes are account/user read and Pages/D1 write; no billing permissions were requested.
2. Verify the intended account's Workers Free plan and remaining shared quotas. If multiple accounts are available and ownership is ambiguous, select the intended account before creating anything.
3. Create a free Pages project and free D1 database, apply the existing migrations, replace the placeholder binding, and publish using Pages. Do not activate paid capacity or purchase a domain.
4. Verify the public `pages.dev` URL, D1 gameplay, asset delivery, private-route protection, runtime CPU/startup behavior and free-account usage.

The existing Sites production remains unchanged. A new Pages deployment starts with its own D1; this task has not migrated existing hosted rooms or enabled private editor authentication. The previously documented CPU, memory and quota validation limits still apply until the real remote validation is possible.
