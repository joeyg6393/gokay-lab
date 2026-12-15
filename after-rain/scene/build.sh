#!/bin/bash
set -eu
cd "$(dirname "$0")"
ZIG=${ZIG:-zig}
"$ZIG" c++ -target wasm32-wasi -fno-exceptions -fno-rtti -std=c++17 -O3 -ffast-math -fvisibility=hidden -c forest.cpp -o forest.o
"$ZIG" cc -target wasm32-wasi -mexec-model=reactor -O3 -Wl,--export=generate -Wl,--export=release -Wl,--export=camera -Wl,--export=mesh -Wl,--strip-all forest.o -o ../forest.wasm
rm forest.o
