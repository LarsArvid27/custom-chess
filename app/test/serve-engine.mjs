/* Stands in for kingbreak.app in the iPhone test: serves ../public/fish with the header from public/_headers. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = join(dirname(fileURLToPath(import.meta.url)), '../../public/fish');
createServer(async (q, r) => {
  try {
    const f = basename(q.url), d = await readFile(join(dir, f));
    r.writeHead(200, { 'Access-Control-Allow-Origin': '*', 'Content-Type': f.endsWith('.wasm') ? 'application/wasm' : 'text/javascript' });
    r.end(d);
  } catch { r.writeHead(404); r.end(); }
}).listen(8200);
