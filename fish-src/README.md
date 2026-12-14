# The Fish: engine source (Fairy-Stockfish, GPL-3)

The Fish bot and Pro game analysis use **Fairy-Stockfish**, a free chess-variant engine by Fabian Fichter
and the Stockfish developers, licensed under the **GNU General Public License v3** (see `public/fish/COPYING.txt`).

What is in the game (`public/fish/`):

| File | What |
|---|---|
| `fish.js`, `fish.wasm` | Fairy-Stockfish compiled to WebAssembly, one thread (works on every browser, no special server headers) |
| `fish-worker.js` | Small Web Worker that passes UCI text between the game and the engine (GPL-3 too) |
| `COPYING.txt`, `AUTHORS.txt` | The license and the engine's authors |
| `SOURCE.txt` | Where to get the source (links here) |

The engine is a separate program. The game only sends it text commands (UCI) through the worker, the same way
chess apps and websites talk to Stockfish. The game's own code is not part of the engine.

## Source

- Upstream: https://github.com/fairy-stockfish/fairy-stockfish.wasm at commit `718ebc6801702408f6650598cc52bcf87946696c`
- Our changes: `kingbreak-single-thread.patch` (runs the search without threads, so no SharedArrayBuffer is needed;
  build flags without NNUE and large boards; one missing `#include`).
- Build: `sh build.sh` (needs git and the Emscripten SDK).

Anyone who gets the game can get this source. Keep this folder and the upstream link working, and keep the credit
in Settings. If you change the engine, publish the changed source here too.
