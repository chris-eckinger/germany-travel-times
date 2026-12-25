#!/bin/sh
# Compiles the program that follows single trips (web/trace.wasm). Needs clang with the WebAssembly target and wasm-ld.
set -e
cd "$(dirname "$0")"
cp ../engine.c engine_with_seeds.c
patch -s engine_with_seeds.c < seeds.patch
clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -msimd128 -mbulk-memory -Wall -Wextra -Wl,--no-entry -Wl,--strip-all -o ../../web/trace.wasm trace.c
rm engine_with_seeds.c
ls -l ../../web/trace.wasm
