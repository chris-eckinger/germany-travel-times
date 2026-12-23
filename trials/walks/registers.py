# Makes variants of engine/walks.c (branch claude/research-walks-tiles) that keep the best value in registers over 4, 6 or 8 walks
# instead of 2. Run beside the folder engine/, then build with walks.c exchanged in page_engine.c and compare with trials/tile-step/in_wasm.mjs.
import re
s=open('engine/walks.c').read()
a=s.index('static inline __attribute__((always_inline)) void find_best'); b=s.index('// One tile by itself')
def gen(K):
    o='static inline __attribute__((always_inline)) void find_best(const int32_t to_place, int32_t width, int32_t count, const uint8_t *numbers, const uint16_t *seconds, const int32_t *row_of) {\n'
    o+='#define ROW(index) rows + row_of[numbers[index]]\n#define WALK(index) ((Four){ 0, 0, 0, 0 } + (to_place ? -(int32_t)seconds[index] : (int32_t)seconds[index]))\n'
    def group(n,first):
        r='{ '
        r+=' '.join(f'const int32_t *p{i} = ROW(index + {i}); const Four w{i} = WALK(index + {i});' for i in range(n))
        r+=' for (int32_t at = 0; at < width; at += 4) { Four m = '+('*(const Four *)(p0 + at) + w0' if first else 'better(to_place, *(Four *)(best + at), *(const Four *)(p0 + at) + w0)')+'; '
        r+=' '.join(f'm = better(to_place, m, *(const Four *)(p{i} + at) + w{i});' for i in range(1,n))
        return r+f' *(Four *)(best + at) = m; }} index += {n}; }}'
    o+=f'    int32_t index = 0; switch (count % {K}) {{\n'
    for n in range(1,K): o+=f'    case {n}: {group(n,1)} break;\n'
    o+=f'    default: {group(K,1)} }}\n    while (index < count) {group(K,0)}\n#undef ROW\n#undef WALK\n}}\n\n'
    return o
for K in (4,6,8):
    open(f'engine/walks_k{K}.c','w').write(s[:a]+gen(K)+s[b:])
