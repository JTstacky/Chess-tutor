// Gets dist/ ready for Cloudflare, after `npm run build`: adds the headers and 404 page, splits files over
// Cloudflare's 25 MiB limit into numbered parts, and stops the deploy if anything still wouldn't fit.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';

const here = import.meta.dirname, dist = join(here, '../dist');
const LIMIT = 25 * 1024 * 1024, PART = 20 * 1024 * 1024, MAX_FILES = 20000;   // free-plan file count
if (!existsSync(join(dist, 'index.html'))) throw new Error('No dist/: run npm run build first');

cpSync(join(here, '_headers'), join(dist, '_headers'));
if (!existsSync(join(dist, '404.html'))) cpSync(join(here, '404.html'), join(dist, '404.html'));
rmSync(join(dist, 'CNAME'), { force: true });   // GitHub Pages only

const files = readdirSync(dist, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => join(e.parentPath, e.name));
for (const file of files) {
  if (statSync(file).size <= LIMIT) continue;
  const name = basename(file), dir = dirname(file), rel = relative(dist, file).replaceAll('\\', '/');
  // Only downloads with a page beside them can be split; the game would break if its own files were.
  const page = join(dir, 'index.html');
  if (!/\.tar\.(xz|gz)$/.test(name) || !existsSync(page)) throw new Error(`${rel} is over 25 MiB and can't be split automatically`);
  const data = readFileSync(file), links = [];
  for (let i = 0; i * PART < data.length; i++) {
    writeFileSync(`${file}.part${i + 1}`, data.subarray(i * PART, (i + 1) * PART));
    links.push(`<a href="./${name}.part${i + 1}" download>part ${i + 1}</a>`);
  }
  const sha = createHash('sha256').update(data).digest('hex');
  const note = `<p id="parts-${name}"><strong>${name}</strong> comes in ${links.length} parts: ${links.join(', ')}. Join them in order (<code>cat ${name}.part* &gt; ${name}</code>). SHA-256 of the joined file: <code style="overflow-wrap:anywhere">${sha}</code></p>`;
  const html = readFileSync(page, 'utf8').replaceAll(`href="./${name}" download`, `href="#parts-${name}"`);
  if (!html.includes('</body>')) throw new Error(`${relative(dist, page)} has no </body> to add the part links to`);
  writeFileSync(page, html.replace('</body>', () => note + '\n</body>'));
  rmSync(file);
  console.log(`split ${rel} into ${links.length} parts`);
}
const count = readdirSync(dist, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).length;
if (count > MAX_FILES) throw new Error(`${count} files: over Cloudflare's ${MAX_FILES}`);
console.log(`dist ready for Cloudflare: ${count} files`);
