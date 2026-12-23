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
