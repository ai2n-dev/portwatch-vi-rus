import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import worker from '../worker.js';

const ctx = { waitUntil() {} };
const env = { ASSETS: { fetch: async request => new Response(new URL(request.url).pathname) } };
const request = (path, method = 'GET') => worker.fetch(new Request('https://portwatch.ai2n.dev' + path, { method }), env, ctx);

test('static routes delegate to ASSETS', async () => {
  assert.equal(await (await request('/')).text(), '/');
  assert.equal(await (await request('/data/tracker.json')).text(), '/data/tracker.json');
});
test('live is JSON and safely disabled without independent analytics', async () => {
  const res = await request('/api/live');
  assert.equal(res.status, 200);
  assert.equal((await res.json()).n, null);
  assert.equal((await request('/api/live', 'POST')).status, 405);
});
test('Lab is routed and explicitly unavailable without D1', async () => {
  assert.equal((await request('/api/lab/me')).status, 503);
  assert.equal((await request('/api/lab/%ZZ')).status, 400);
  assert.equal((await request('/api/unknown')).status, 404);
});
test('build publishes expected files and excludes operational sources', async () => {
  for (const path of ['index.html', 'lab/index.html', 'data/tracker.json', 'news/index.html', 'news/feed.xml', 'sitemap.xml', 'robots.txt']) await access('_site/' + path);
  for (const path of ['dashboard', 'functions', 'scripts', 'supabase', 'fluxer', 'worker.js', 'package.json', '.github']) await assert.rejects(access('_site/' + path));
  const sitemap = await readFile('_site/sitemap.xml', 'utf8');
  assert.match(sitemap, /<loc>https:\/\/portwatch\.ai2n\.dev\//);
  assert.doesNotMatch(sitemap, /<loc>https:\/\/portwatch-vi\.xyz\//);
});

test('upstream affiliate ads are excluded from deployed home and module', async () => {
  const html = await readFile('_site/index.html', 'utf8');
  assert.doesNotMatch(html, /\bid=["']ig-(?:deal|banner)["']|footer\.sponsor|instant-gaming\.com|gamer-053645e/i);
  const sponsor = await readFile('_site/assets/js/sponsor.js', 'utf8');
  assert.match(sponsor, /^export function renderSponsor\(\) \{\}\s*$/);
  await assert.rejects(access('_site/assets/img/instant-gaming-logo.svg'));
});

test('Russian fork navigation and branding are preserved', async () => {
  const html = await readFile('_site/index.html','utf8');
  assert.match(html, /<html lang="ru">/);
  assert.match(html, /https:\/\/github\.com\/ai2n-dev\/portwatch-vi-rus/);
  assert.doesNotMatch(html, /class="(?:follow-x|join-fx)"|fluxer\.gg\/OnlxqoHf|github\.com\/4lwayz\/portwatch-vi|portwatch-vi\.xyz/);
  const ru = JSON.parse(await readFile('_site/assets/i18n/ru.json','utf8'));
  assert.equal(ru['hero.starGh'],'Поддержать на GitHub');
});
