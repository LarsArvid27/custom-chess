#!/bin/sh
# Rebuilds public/fish/fish.js and public/fish/fish.wasm (Fairy-Stockfish, single-thread WebAssembly).
# Needs git and the Emscripten SDK (https://emscripten.org, built with emcc 7.0.5). Run from this folder: sh build.sh
set -e
UPSTREAM=https://github.com/fairy-stockfish/fairy-stockfish.wasm
COMMIT=718ebc6801702408f6650598cc52bcf87946696c
rm -rf build && git clone -q "$UPSTREAM" build && cd build && git checkout -q "$COMMIT"
git apply ../kingbreak-single-thread.patch
cd src && make -j4 build ARCH=wasm nnue=no largeboards=no
cp stockfish.js ../../../public/fish/fish.js
cp stockfish.wasm ../../../public/fish/fish.wasm
echo "Done: public/fish/fish.js and public/fish/fish.wasm"
