# Cloudflare Workers — portwatch.ai2n.dev

Production branch: main. Repository root: /. Build command: `npm run build` (optional with dependency installation: the root postinstall hook also builds). Deploy command: `npx wrangler deploy`. Worker name in the dashboard must match `portwatch-vi-rus`; if the existing Worker uses another name, change the name in wrangler.toml or supply that name in the deploy command. Attach portwatch.ai2n.dev to that Worker in Settings → Domains & Routes. DNS and dashboard settings are not managed by this repository.

The Worker serves only the generated _site directory. API handlers retain their original logic. The local dashboard, SQL, server scripts and repository metadata are not public assets. GitHub Actions validates instead of deploying to the upstream Cloudflare Pages project.

Lab requires an independent Cloudflare D1 database with the binding LAB_DB, initialized from fluxer/schema.sql, and the Fluxer OAuth/bot/session variables documented in functions/api/lab/[[path]].js. Configure OAuth redirect URI https://portwatch.ai2n.dev/api/lab/callback and LAB_ORIGIN=https://portwatch.ai2n.dev. Add the actual database_id to wrangler.toml; never commit secrets. Without D1 the Lab API intentionally returns HTTP 503; the homepage and static community data remain available.

Upstream Supabase analytics are disabled for the fork; use an independent Supabase project and public credentials before enabling them. IndexNow and Search Console verification need this domain's own setup.

Local check: npm install; npm test; npx wrangler deploy --dry-run.

## Upstream synchronization
The scheduled "Sync upstream safely" workflow runs hourly at minute 23 UTC and can also be started manually in GitHub Actions. Enable Actions on this fork if GitHub disabled scheduled workflows by default. It merges the original repository with production main, preserves fork workflows and independent analytics, validates the static build, API, ad removal and Wrangler dry-run, and pushes only a passing merge. Conflicts or concurrent changes fail closed, without a force push. The Cloudflare Git integration must be enabled for main; verify its build status after a bot push. If it doesn't react, retry deployment in Cloudflare. Do not click "Discard commits" in Sync fork; that removes fork-specific changes. Prefer the workflow over GitHub's unvalidated Update branch button.

The upstream scout and lab scheduled jobs are removed from this fork; upstream's published data is synchronized rather than recalculated using upstream services. Instant Gaming placeholders and footer disclosure are removed during every build, and the sponsor module becomes a no-op. Original HTML and generator sources remain mergeable; generated HTML/XML use the fork domain.

## Russian overlay
The public build localizes the homepage using localization/ru.json, replaces the original project links with the fork, removes the owner's X/Fluxer buttons and pinned promo, and keeps plain-text attribution. The original Lab reporting UI is retained in source but the public page is a Russian status page until the fork has independent D1/OAuth. The sync workflow uses offline Argos Translate for new public data strings and caches them in localization/cache.json. Translation quality and coverage of new upstream fields need review. The original tracker sources and project links are retained except links to the original tracker/owner.
