#!/bin/sh
# Compiles the engine to WebAssembly (engine/engine.wasm) and natively: engine/build/engine_native (stations as places, starter
# data layout), engine/build/tile_matrix (tiles as places, real data files) and engine/build/list_results (chosen places to
# every tile of Germany, as the website calculates them; for the results of the prestored lists).
# Needs clang with the WebAssembly target and LLVM's linker (wasm-ld). The native program also compiles with gcc.
set -e
cd "$(dirname "$0")"
mkdir -p build
clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -mbulk-memory -Wall -Wextra -Wl,--no-entry -Wl,--strip-all -o engine.wasm engine.c
${CC:-clang} -O3 -Wall -Wextra -o build/engine_native native_run.c
${CC:-clang} -O3 -Wall -Wextra -o build/tile_matrix tile_matrix.c -lm
${CC:-clang} -O3 -Wall -Wextra -o build/list_results list_results.c -lm
ls -l engine.wasm build/engine_native build/tile_matrix build/list_results
