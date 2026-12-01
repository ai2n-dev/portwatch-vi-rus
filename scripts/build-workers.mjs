// Produce a clean, allowlisted static directory for Workers. No network calls during build.
import { cp, mkdir, readFile, writeFile, rm, readdir } from 'node:fs/promises';
import { dirname, join, resolve, relative, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { buildSite, INDEXNOW_KEY } from './lib/site-build.mjs';
import { loadLocale, localizeData, localizeAssets, localizeHtml, localizeXml } from './localize-workers.mjs';

const out = resolve('_site');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const path of ['index.html', 'assets', 'data', 'lab']) {
  await cp(path, join(out, path), { recursive: true });
}
for (const path of ['lab/sim.html', 'assets/js/lab-sim.js', 'assets/i18n/README.md']) {
  await rm(join(out, path), { force: true });
}
const {dict,cache} = await loadLocale();
const data = localizeData(JSON.parse(await readFile('data/tracker.json', 'utf8')), cache);
await writeFile(join(out,'data/tracker.json'), JSON.stringify(data));
await localizeAssets(out,dict,cache);
const { files } = buildSite(data);
for (const [path, content] of Object.entries(files)) {
  // The original site's IndexNow and Google verification keys do not belong to this fork.
  if (path === INDEXNOW_KEY + '.txt') continue;
  const target = resolve(out, path);
  if (!target.startsWith(out + sep)) throw new Error('Invalid generated path: ' + path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content);
}
await writeFile(join(out, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: https://portwatch.ai2n.dev/sitemap.xml\n');

async function walk(dir) {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else if (entry.isFile()) files.push(path);
  }
  return files.sort();
}
// Keep upstream sources mergeable. Remove advertising from the actual deployment every time.
const home = join(out, 'index.html');
let html = await readFile(home, 'utf8');
html = html
  .replace(/<!--\s*Sponsored:[\s\S]*?-->/gi, '')
  .replace(/<(aside|section)\b[^>]*\bid=["']ig-(?:deal|banner)["'][^>]*>[\s\S]*?<\/\1>/gi, '')
  .replace(/<p\b[^>]*\bdata-i18n=["']footer\.sponsor["'][^>]*>[\s\S]*?<\/p>/gi, '');
if (/\bid=["']ig-(?:deal|banner)["']|footer\.sponsor|instant-gaming\.com|gamer-053645e/i.test(html)) {
  throw new Error('Upstream advertising markup changed; update the fork filter before publishing.');
}
await writeFile(home, html);
// Disable the upstream dynamic import without modifying its callers. A harmless stub
// also prevents errors if a future app.js still imports this module.
await writeFile(join(out, 'assets/js/sponsor.js'), 'export function renderSponsor() {}\n');
await rm(join(out, 'assets/img/instant-gaming-logo.svg'), { force: true });

const assetFiles = (await walk(join(out, 'assets'))).filter(p => /\.(css|js)$/.test(p));
const hash = createHash('sha256');
for (const path of assetFiles) hash.update(relative(out, path)).update(await readFile(path));
const version = hash.digest('hex').slice(0, 12);
for (const path of await walk(out)) {
  if (path.endsWith('.html')) {
    const html = localizeHtml(await readFile(path, 'utf8'),dict,cache);
    await writeFile(path, html.replace(/(assets\/(?:css|js)\/[A-Za-z0-9_-]+\.(?:css|js))(["'])/g, '$1?v=' + version + '$2'));
  } else if (path.endsWith('.xml')) {
    const xml = await readFile(path, 'utf8');
    await writeFile(path, localizeXml(xml));
  } else if (assetFiles.includes(path) && path.endsWith('.js')) {
    const js = await readFile(path, 'utf8');
    await writeFile(path, js.replace(/(from ['"]\.\/[A-Za-z0-9_-]+\.js)(['"])/g, '$1?v=' + version + '$2'));
  }
}
console.log('Workers assets ready in _site/ (' + (await walk(out)).length + ' files; version ' + version + ')');
