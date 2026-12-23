#!/bin/sh
# Compiles the engine to WebAssembly (engine/engine.wasm) and natively: engine/build/engine_native (stations as places, starter
# data layout), engine/build/tile_matrix (tiles as places, real data files) and engine/build/list_results (chosen places to
# every tile of Germany, as the website calculates them; for the results of the prestored lists). Also the reader of the
# ready-made lists (engine/list_file.wasm) and the program that packs them (engine/build/pack_list); these two need
# -ffp-contract=off, since packing and reading must do the same arithmetic to the last bit.
# engine.wasm uses WebAssembly's 128-bit SIMD (the tile step works on eight tiles at once), as list_file.wasm does.
# Needs clang with the WebAssembly target and LLVM's linker (wasm-ld). The native program also compiles with gcc.
set -e
cd "$(dirname "$0")"
mkdir -p build
case "$(uname -m)" in x86_64) SIMD="-msse4.1 -Wno-psabi";; *) SIMD="-Wno-psabi";; esac      # the same width natively
clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -msimd128 -mbulk-memory -Wall -Wextra -Wl,--no-entry -Wl,--strip-all -o engine.wasm engine.c
${CC:-clang} -O3 $SIMD -Wall -Wextra -o build/engine_native native_run.c
${CC:-clang} -O3 $SIMD -Wall -Wextra -o build/tile_matrix tile_matrix.c -lm
${CC:-clang} -O3 $SIMD -Wall -Wextra -o build/list_results list_results.c -lm
clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin-memcpy -msimd128 -mbulk-memory -ffp-contract=off -Wall -Wextra -Wno-unused-function -Wl,--no-entry -Wl,--strip-all -o list_file.wasm list_file.c
${CC:-clang} -O3 -ffp-contract=off -Wall -Wextra -o build/pack_list pack_list.c -lm
ls -l engine.wasm list_file.wasm build/engine_native build/tile_matrix build/list_results build/pack_list
