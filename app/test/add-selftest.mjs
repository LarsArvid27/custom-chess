/* Puts selftest.js inside a built copy of the game: node test/add-selftest.mjs <folder with index.html> */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const f = join(process.argv[2], 'index.html');
const test = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'selftest.js'), 'utf8');
let html = readFileSync(f, 'utf8');
/* The game's own names (S, act, render) only exist inside its script, so the test goes in there too. */
const at = html.indexOf('let lp=null,skipClick=false;');
if (at < 0) throw Error('index.html changed: place for the test not found');
html = html.slice(0, at) + test + '\n' + html.slice(at);
writeFileSync(f, html);
