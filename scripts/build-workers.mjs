// Produce a clean, allowlisted static directory for Workers. No network calls during build.
import { cp, mkdir, readFile, writeFile, rm, readdir } from 'node:fs/promises';
import { dirname, join, resolve, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { buildSite, INDEXNOW_KEY } from './lib/site-build.mjs';

const out = resolve('_site');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const path of ['index.html', 'assets', 'data', 'lab']) {
  await cp(path, join(out, path), { recursive: true });
}
for (const path of ['lab/sim.html', 'assets/js/lab-sim.js', 'assets/i18n/README.md']) {
  await rm(join(out, path), { force: true });
}
const data = JSON.parse(await readFile('data/tracker.json', 'utf8'));
const { files } = buildSite(data);
for (const [path, content] of Object.entries(files)) {
  // The original site's IndexNow and Google verification keys do not belong to this fork.
  if (path === INDEXNOW_KEY + '.txt') continue;
  const target = resolve(out, path);
  if (!target.startsWith(out + '/'+ '') && !target.startsWith(out + '\\')) throw new Error('Invalid generated path: ' + path);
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
const assetFiles = (await walk(join(out, 'assets'))).filter(p => /\.(css|js)$/.test(p));
const hash = createHash('sha256');
for (const path of assetFiles) hash.update(relative(out, path)).update(await readFile(path));
const version = hash.digest('hex').slice(0, 12);
for (const path of await walk(out)) {
  if (path.endsWith('.html')) {
    const html = await readFile(path, 'utf8');
    await writeFile(path, html.replace(/(assets\/(?:css|js)\/[A-Za-z0-9_-]+\.(?:css|js))(["'])/g, '$1?v=' + version + '$2'));
  } else if (assetFiles.includes(path) && path.endsWith('.js')) {
    const js = await readFile(path, 'utf8');
    await writeFile(path, js.replace(/(from ['"]\.\/[A-Za-z0-9_-]+\.js)(['"])/g, '$1?v=' + version + '$2'));
  }
}
console.log('Workers assets ready in _site/ (' + (await walk(out)).length + ' files; version ' + version + ')');
