#!/bin/sh
# Compiles the engine to WebAssembly (engine/engine.wasm) and natively: engine/build/engine_native (stations as places, starter
# data layout), engine/build/tile_matrix (tiles as places, real data files) and engine/build/list_results (chosen places to
# every tile of Germany, as the website calculates them; for the results of the prestored lists). Also the reader of the
# ready-made lists (engine/list_file.wasm) and the program that packs them (engine/build/pack_list); these two need
# -ffp-contract=off, since packing and reading must do the same arithmetic to the last bit.
# engine/build/pack_patterns packs running patterns into a pattern file (called by prep/patterns.py).
# web/unpack_tiles.js holds the reader of the tile files (engine/unpack_tiles.c) as text: 2 KB that the page always needs, so no file of its own.
# Needs clang with the WebAssembly target and LLVM's linker (wasm-ld). The native program also compiles with gcc.
set -e
cd "$(dirname "$0")"
mkdir -p build
clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -msimd128 -mbulk-memory -Wall -Wextra -Wl,--no-entry -Wl,--strip-all -o engine.wasm page_engine.c
${CC:-clang} -O3 -Wall -Wextra -o build/engine_native native_run.c
${CC:-clang} -O3 -Wall -Wextra -o build/tile_matrix tile_matrix.c -lm
${CC:-clang} -O3 -Wall -Wextra -o build/list_results list_results.c -lm
clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin-memcpy -msimd128 -mbulk-memory -ffp-contract=off -Wall -Wextra -Wno-unused-function -Wl,--no-entry -Wl,--strip-all -o list_file.wasm list_file.c
${CC:-clang} -O3 -ffp-contract=off -Wall -Wextra -o build/pack_list pack_list.c -lm
${CC:-clang} -O3 -Wall -Wextra -o build/pack_patterns pack_patterns.c
clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -mbulk-memory -Wall -Wextra -Wl,--no-entry -Wl,--strip-all -Wl,--import-memory -Wl,-z,stack-size=8192 -o build/unpack_tiles.wasm unpack_tiles.c
printf '// Written by engine/build.sh from engine/unpack_tiles.c.\nexport const unpackTilesCode = "%s";\n' "$(base64 < build/unpack_tiles.wasm | tr -d '\n')" > ../web/unpack_tiles.js
ls -l engine.wasm list_file.wasm build/engine_native build/tile_matrix build/list_results build/pack_list build/pack_patterns
