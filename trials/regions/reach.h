// Leaves out the arrows that a detour replaces, before the calculation over all regions. Every value and every possible first crossing stays the same.
#pragma once
#include "graph.h"
// Values ask only which crossing rides can still be reached. An arrow c -> x is left out when another arrow of c leads to x as well (transitive reduction):
// every crossing ride still reaches exactly the same ones, so every value stays as it is. "other" asks whether any of its rides is at least as good; a ride that
// another one of the list reaches is never better than that one, so it can go too. Arrows only lead to later numbers.
struct Reach {
    size_t n, words; vector<uint64_t> bits; bool ordered = true;
    Reach(const Edges &next, size_t count) : n(count), words((count + 511) / 512 * 8), bits(n * words, 0) {
        for (size_t c = n; c-- > 0;) { uint64_t *own = &bits[c * words]; own[c >> 6] |= 1ull << (c & 63); vector<int32_t> to(next.to.begin() + next.first[c], next.to.begin() + next.first[c + 1]); std::sort(to.begin(), to.end());
            for (int32_t x : to) { if (x <= (int32_t)c) { ordered = false; continue; } if (own[x >> 6] >> (x & 63) & 1) continue; const uint64_t *of = &bits[x * words]; for (size_t k = c >> 6; k < words; k++) own[k] |= of[k]; } }
    }
};
static Edges reduced(const Edges &all, const Reach &reach) {
    vector<vector<int32_t>> lists(reach.n);
    #pragma omp parallel
    { vector<uint64_t> seen(reach.words);
      #pragma omp for schedule(dynamic, 64)
      for (size_t c = 0; c < reach.n; c++) { vector<int32_t> to; for (uint32_t e = all.first[c]; e < all.first[c + 1]; e++) if (all.to[e] > (int32_t)c) to.push_back(all.to[e]);          // earlier ones never count
        std::sort(to.begin(), to.end()); std::fill(seen.begin(), seen.end(), 0);
        for (int32_t x : to) { if (seen[x >> 6] >> (x & 63) & 1) continue; lists[c].push_back(x); const uint64_t *of = &reach.bits[x * reach.words]; for (size_t k = x >> 6; k < reach.words; k++) seen[k] |= of[k]; } } }
    return packed(lists);
}
static void leave_out_detours(Edges &next, Edges &other, size_t n) {
    const double x = now(); const Reach reach(next, n); if (!reach.ordered) { fprintf(stderr, "an arrow leads back\n"); exit(1); } const double y = now(); next = reduced(next, reach); other = reduced(other, reach);
    printf("arrows that no detour replaces: next %.2f M, other %.2f M; reach %.1f s, leaving out %.1f s, %.2f GB\n", next.to.size() / 1e6, other.to.size() / 1e6, y - x, now() - y, reach.bits.size() * 8 / 1e9);
}
