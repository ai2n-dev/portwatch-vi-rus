# Cloudflare Workers — portwatch.ai2n.dev

Production branch: main. Repository root: /. Build command: `npm run build` (optional with dependency installation: the root postinstall hook also builds). Deploy command: `npx wrangler deploy`. Worker name in the dashboard must match `portwatch-vi-rus`; if the existing Worker uses another name, change the name in wrangler.toml or supply that name in the deploy command. Attach portwatch.ai2n.dev to that Worker in Settings → Domains & Routes. DNS and dashboard settings are not managed by this repository.

The Worker serves only the generated _site directory. API handlers retain their original logic. The local dashboard, SQL, server scripts and repository metadata are not public assets. GitHub Actions validates instead of deploying to the upstream Cloudflare Pages project.

Lab requires an independent Cloudflare D1 database with the binding LAB_DB, initialized from fluxer/schema.sql, and the Fluxer OAuth/bot/session variables documented in functions/api/lab/[[path]].js. Configure OAuth redirect URI https://portwatch.ai2n.dev/api/lab/callback and LAB_ORIGIN=https://portwatch.ai2n.dev. Add the actual database_id to wrangler.toml; never commit secrets. Without D1 the Lab API intentionally returns HTTP 503; the homepage and static community data remain available.

Upstream Supabase analytics are disabled for the fork; use an independent Supabase project and public credentials before enabling them. IndexNow and Search Console verification need this domain's own setup.

Local check: npm install; npm test; npx wrangler deploy --dry-run.
