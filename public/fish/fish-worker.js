// Kingbreak: runs Fairy-Stockfish (fish.js + fish.wasm, GPL-3, see SOURCE.txt) in a Web Worker.
// The game sends UCI text commands and gets the engine's output lines back, one message per line.
// {file, text} writes a variant file into the engine's own file system (for "setoption name VariantPath").
// This file is also licensed under the GPL-3.
// The iPhone app loads these files from kingbreak.app and says where they are in KB_FISH.
const BASE = self.KB_FISH || '';
importScripts(BASE + 'fish.js');
let sf = null;
const waiting = [];
function take(d) {
  if (typeof d === 'string') sf.postMessage(d);
  else if (d && d.file) sf.FS.writeFile(d.file, d.text);
}
Stockfish({ locateFile: (f) => (f.endsWith('.wasm') ? BASE + 'fish.wasm' : f) })
  .then((m) => {
    sf = m;
    sf.addMessageListener((line) => postMessage(line));
    waiting.splice(0).forEach(take);
  })
  .catch((err) => postMessage({ err: String(err) }));
onmessage = (e) => (sf ? take(e.data) : waiting.push(e.data));
