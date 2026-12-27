/* Makes www/, the copy of the game that goes inside the app: node scripts/build-www.mjs [ios|android]
   The game is ../public, unchanged except for the head of index.html:
   - native.js (src/native.js + Supabase) is loaded first,
   - the fonts come from the app instead of Google, so they also work offline. */
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(app, '..', 'public'), www = join(app, 'www');
const target = process.argv[2] || 'android';
if (!['ios', 'android'].includes(target)) throw Error('Use ios or android');

/* Only the website needs these. The chess engine stays out of the iPhone app because of its license (see src/native.js). */
const skip = new Set(['_headers', 'screenshots', 'email', 'sw.js', 'manifest.webmanifest', ...(target === 'ios' ? ['fish'] : [])]);
rmSync(www, { recursive: true, force: true });
cpSync(pub, www, { recursive: true, filter: (f) => !skip.has(relative(pub, f).split(sep)[0]) });

await build({ entryPoints: [join(app, 'src/native.js')], bundle: true, minify: true, format: 'iife', target: ['safari16', 'chrome100'], outfile: join(www, 'native.js'), logLevel: 'warning' });

let html = readFileSync(join(www, 'index.html'), 'utf8');
const swap = (re, to) => { if (!re.test(html)) throw Error('index.html changed, not found: ' + re); html = html.replace(re, () => to); };

const link = /<link href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)" rel="stylesheet">/;
const url = html.match(link)?.[1];
if (!url) throw Error('index.html changed: font link not found');
const get = async (u) => { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15' } }); if (!r.ok) throw Error(u + ' ' + r.status); return r; };
let css = await (await get(url.replaceAll('&amp;', '&'))).text();
/* English and Spanish only need the latin parts. */
css = [...css.matchAll(/\/\* (latin|latin-ext) \*\/\s*(@font-face \{[^}]+\})/g)].map((m) => m[2]).join('\n');
mkdirSync(join(www, 'fonts'), { recursive: true });
const files = [...new Set(css.match(/https:\/\/fonts\.gstatic\.com\/[^)]+/g))];
if (!files.length) throw Error('No fonts found');
await Promise.all(files.map(async (f, i) => { writeFileSync(join(www, 'fonts', `f${i}.woff2`), Buffer.from(await (await get(f)).arrayBuffer())); }));
files.forEach((f, i) => { css = css.replaceAll(f, `f${i}.woff2`); });
writeFileSync(join(www, 'fonts/fonts.css'), css);

swap(link, '<link href="fonts/fonts.css" rel="stylesheet">');
swap(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\n/, '');
swap(/<link rel="manifest"[^>]*>\n/, '');
swap(/<meta charset="utf-8">/, '<meta charset="utf-8">\n<script src="native.js"></script>');
writeFileSync(join(www, 'index.html'), html);
console.log(`www/ is ready for ${target}: ${files.length} font files`);
