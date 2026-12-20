#!/bin/sh
# Compiles the engine to WebAssembly. Needs clang with the WebAssembly target and LLVM's linker (wasm-ld).
set -e
cd "$(dirname "$0")"
clang --target=wasm32 -O3 -nostdlib -ffreestanding -fno-builtin -mbulk-memory -Wl,--no-entry -Wl,--strip-all -o engine.wasm engine.c
ls -l engine.wasm
