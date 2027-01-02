/* Writes the offline file list and a version (a hash of those files) into sw.js.
   node tools/stamp.mjs           after changing the game
   node tools/stamp.mjs --check   fails if sw.js is out of date */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const list = (dir, ext) => readdirSync(root + dir).filter(f => f.endsWith(ext)).sort().map(f => `${dir}/${f}`);
/* Big icons are fetched by the phone when it installs the app, so they are not needed offline. */
/* src/real*.js and real/ are the realistic sample: only someone who opens it fetches them. */
const files = ['index.html', 'style.css', 'raftaar.webmanifest', ...list('src', '.js').filter(f => !f.startsWith('src/real')), ...list('vendor', '.js'), ...list('fonts', '.woff2'), 'icons/raftaar-192.png'];

const hash = createHash('sha256');
for (const f of files) hash.update(f).update('\0').update(readFileSync(root + f)).update('\0');
const version = hash.digest('hex').slice(0, 10);

const was = readFileSync(root + 'sw.js', 'utf8');
const now = was
  .replace(/^const VERSION = .*$/m, `const VERSION = "${version}";`)
  .replace(/^const FILES = \[[^\]]*\];$/m, `const FILES = [\n${files.map(f => `  "./${f}",`).join('\n')}\n];`);

if (process.argv.includes('--check')) {
  if (was !== now) { console.error('sw.js is out of date. Run: node tools/stamp.mjs'); process.exit(1); }
  console.log(`sw.js is current: ${version}, ${files.length} files`);
} else { writeFileSync(root + 'sw.js', now); console.log(`stamped ${version}, ${files.length} files`); }
