# Cloudflare Workers Free preparation — no deployment

This target is separate from ChatGPT Sites. No paid resources, billing changes, domain purchases or deployments are performed by the preparation scripts.

## Prepare locally

Use the project's supported Node version and installed dependencies:

```sh
node scripts/prepare-cloudflare-free.mjs
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js deploy --dry-run --config .cloudflare-free/wrangler.json --outdir .cloudflare-free/dry-run
node scripts/measure-cloudflare-free.mjs /absolute/local/usage-report.json
```

The first command builds the standalone wrapper, copies the compiled server/client into ignored `.cloudflare-free/`, and generates its Wrangler configuration. The database UUID is a placeholder, not a real remote binding. It does not select or change the account's billing plan. The dry run validates locally and exits without uploading. Measurement uses an ephemeral local D1 database, actual query metadata, virtual time and seeded cards; it never uses remote D1.

Preparation temporarily writes the standalone build to `dist`. Before saving/publishing through Sites, restore its normal build:

```sh
npm run build
```

The saved version for this task was packaged after restoring that normal Sites build. The `.openai` Site identity and existing production remain unchanged.

## What is included

- Workers Static Assets for client assets; no R2, KV, paid services, scheduled jobs or paid logs configured.
- One D1 binding named `DB`, using the existing `drizzle/` migrations.
- Public room bearer-token gameplay preserved.
- Identity headers supplied by a browser are stripped. Owner routes and ChatGPT-only sign-in routes fail closed on standalone Cloudflare. They remain available through the existing Sites host; no standalone owner authentication is claimed.
- Public UI polls waiting turns every 2 seconds, own turns every 4 seconds, lobby/results every 5 seconds; delays follow responses. Hidden tabs and closed tables do not make recurring requests. Becoming visible checks immediately.

The standalone ZIP contains `.cloudflare-free/{wrangler.json,server/,client/}` and sibling `drizzle/`. Keep that structure when extracting so `migrations_dir: ../drizzle` resolves correctly. Do not commit generated runtime files or real credentials.

## Gates before any future hosting action

1. Sign in to the intended Cloudflare account and verify Workers **Free**, available account-wide request/DB quotas, and no paid upgrade. A configuration filename cannot enforce a $0 account plan. Current CLI check found no authenticated account.
2. After explicit authorization for remote preparation, create/bind a free D1 database and apply the existing migrations. Back up/migrate existing hosted room data separately if continuity with the Sites deployment is desired. Local QA does not migrate production data.
3. Authorize a separate remote validation step to measure actual 10 ms CPU, 128 MB isolate memory and 1-second startup compliance. Dry run and Node CPU diagnostics do not certify these limits. No remote upload was attempted here.
4. Keep owner routes closed until a trusted standalone authentication design is selected and verified.
5. Start with a small beta and monitor account-wide usage. The free service can stop accepting dynamic requests/queries at its limits; the model is a usage budget, not a traffic cap or uptime guarantee.

No command above publishes the game. Any real deploy/upload, paid plan, billing change or purchased domain remains outside this save-only task.
