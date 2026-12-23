#!/bin/sh
# Compiles the two modules of the trial into page/. Needs clang with the WebAssembly target and wasm-ld, like engine/build.sh.
set -e
cd "$(dirname "$0")"
options="--target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -mbulk-memory -Wall -Wextra -Wl,--no-entry -Wl,--strip-all -z stack-size=262144"
clang $options -DWITH_ENGINE -o page/engine-timelines.wasm timelines.c
clang $options -o page/tilestep.wasm timelines.c
clang $options -msimd128 -o page/tilestep-simd.wasm timelines.c
clang $options -msimd128 -o page/recolour.wasm recolour.c
ls -l page/*.wasm
# The block step for helpers: walks.c with its reader of staircases under another name, so that blocks.c can put its own in its place.
mkdir -p build
sed 's/^static int32_t read_stairs(/static __attribute__((unused)) int32_t read_stairs_of_engine(/' ../../engine/walks.c > build/walks_for_helpers.h
clang $options -msimd128 -DWITH_ENGINE -o page/engine-blocks.wasm blocks.c
clang $options -msimd128 -Ibuild -Wno-unused-function -Wno-unused-variable -o page/blockstep.wasm blocks.c
ls -l page/engine-blocks.wasm page/blockstep.wasm
