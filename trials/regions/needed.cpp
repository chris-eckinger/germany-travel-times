// Which pairs "entry -> next exit" does some best journey need? For every chosen target station: the best arrival from every crossing ride (backwards over
// the graph), then forwards from the crossing rides that a journey may start with. Usage: needed <dump> <regions.i4> <kind> <ticket> <batches of 16 targets per region, 0 = all> [region]
#include "graph.h"
#include <memory>
#include <fcntl.h>
#include <unistd.h>
using std::unique_ptr;
// Thirty-two targets at once: only the order of the arrivals at a target matters, so each arrival is replaced by its rank among those of that target.
typedef __m512i Ranks; typedef __mmask32 Mask32; static const int WIDE = 32; static const uint16_t NO_RANK = 0xFFFF;
int main(int count, char **a) {
    setvbuf(stdout, 0, _IOLBF, 0);
    double t = now(); const Window w = load_window(a[1], a[2], atoi(a[3]), atoi(a[4])); const int batches = atoi(a[5]), only = count > 6 ? atoi(a[6]) : -1;
    printf("window: %zu rides, %zu crossing, %.1f s\n", w.rides_total, w.crossings.size(), now() - t); t = now();
    // KEEP_GRAPH: keeps the graph and the arrivals on disk, for trials on an unchanged timetable
    const string base = string(a[2]) + ".work-" + a[3] + a[4]; const bool keep = getenv("KEEP_GRAPH"); const Graph g = keep ? graph_of(w, base + ".graph", base) : build_graph(w, base); const size_t n = w.crossings.size(); printf("graph: next %.1f M, other %.1f M, %.1f s\n", g.next.to.size() / 1e6, g.other.to.size() / 1e6, now() - t); fflush(stdout);
    vector<uint8_t> marked(g.next.to.size(), 0); size_t marks = 0; double arrivals_time = 0, reduce_time = 0, value_time = 0, mark_time = 0; size_t batches_done = 0, pairs_needed = 0, sources = 0;
    for (int target = 0; target < w.region_count; target++) {
        if (only >= 0 && target != only) continue;
        const Region &region = w.regions[target]; const size_t width = region.stations.size(); double began = now();
        // arrivals at every station of the target region: from its entries, and for its exits when one stays instead
        vector<int32_t> slot(n, -1); for (size_t i = 0; i < region.entries.size(); i++) slot[region.entries[i]] = (int32_t)i; vector<int32_t> slot_exit(n, -1); for (size_t i = 0; i < region.exits.size(); i++) slot_exit[region.exits[i]] = (int32_t)i;
        vector<int32_t> stations; { uint32_t seed = 12345 + target; vector<int32_t> all(width); std::iota(all.begin(), all.end(), 0); if (batches) { for (size_t i = width; i > 1; i--) { seed = seed * 1664525u + 1013904223u; std::swap(all[i - 1], all[(seed >> 8) % i]); } all.resize(std::min<size_t>(width, 16 * batches)); } stations = all; }
        const size_t arrived_at = stations.size(), ways = region.entries.size(), rows = ways + region.exits.size(); unique_ptr<int32_t[]> table(new int32_t[arrived_at * rows]);        // per station: from every entry, then for every exit
        for (int side = 0; side < 2; side++) {
            const size_t starts = side ? region.exits.size() : ways, shift = side ? ways : 0, block = width * sizeof(Lanes); const string name = arrivals_file(base, target, side); const int file = open(name.c_str(), O_RDONLY); if (file < 0) { perror(name.c_str()); exit(1); }
            #pragma omp parallel
            { vector<Lanes> arrived(width);
              #pragma omp for schedule(dynamic)
              for (size_t s = 0; s < starts; s += LANES) {
                for (size_t done = 0; done < block;) { const ssize_t got = pread(file, (char *)arrived.data() + done, block - done, s / LANES * block + done); if (got <= 0) { perror(name.c_str()); exit(1); } done += got; }
                const size_t lanes = std::min<size_t>(LANES, starts - s); for (size_t i = 0; i < arrived_at; i++) memcpy(&table[i * rows + shift + s], &arrived[stations[i]], 4 * lanes); } }
            close(file); if (!keep) remove(name.c_str());
        }
        arrivals_time += now() - began; began = now();
        // A station whose arrivals are a rising function of another station's (typically the next stop of a line) needs no link the other one does not need.
        vector<int32_t> kept; {
            vector<int32_t> place(width, -1), stands_for(arrived_at, -1); for (size_t i = 0; i < arrived_at; i++) place[stations[i]] = (int32_t)i;
            vector<vector<int32_t>> children(arrived_at); vector<vector<std::pair<int32_t, int32_t>>> before_it(arrived_at);
            { vector<int64_t> pairs; for (const Ride &r : region.rides) { const int32_t x = place[w.local_number[r.from]], y = place[w.local_number[r.to]]; if (x >= 0 && y >= 0 && x != y) pairs.push_back((int64_t)y << 32 | x); } std::sort(pairs.begin(), pairs.end());
              for (size_t i = 0; i < pairs.size();) { size_t j = i; while (j < pairs.size() && pairs[j] == pairs[i]) j++; before_it[pairs[i] >> 32].push_back({(int32_t)(j - i), (int32_t)pairs[i]}); i = j; } }
            for (size_t i = 0; i < arrived_at; i++) { auto &list = before_it[i]; std::sort(list.rbegin(), list.rend()); if (list.size() > 4) list.resize(4); const int32_t g = region.stations[stations[i]]; int more = 0; for (int32_t f = w.offsets[g]; f < w.offsets[g + 1] && more < 4; f++) { const int32_t x = place[w.local_number[w.targets[f]]]; if (x >= 0 && x != (int32_t)i) { list.push_back({0, x}); more++; } } for (auto &q : list) children[q.second].push_back((int32_t)i); }
            vector<std::pair<int32_t, int32_t>> found;
            #pragma omp parallel
            { vector<int32_t> order(rows); vector<uint64_t> keyed(rows); vector<std::pair<int32_t, int32_t>> mine;
              #pragma omp for schedule(dynamic, 16)
              for (size_t i = 0; i < arrived_at; i++) { if (children[i].empty()) continue; const int32_t *a = &table[i * rows]; for (size_t r = 0; r < rows; r++) keyed[r] = (uint64_t)a[r] << 32 | r; std::sort(keyed.begin(), keyed.end());
                for (int32_t child : children[i]) { const int32_t *b = &table[child * rows]; bool good = true; for (size_t r = 1; r < rows && good; r++) { const int32_t x = b[(uint32_t)keyed[r - 1]], y = b[(uint32_t)keyed[r]]; good = keyed[r - 1] >> 32 == keyed[r] >> 32 ? x == y : x <= y; } if (good) mine.push_back({child, (int32_t)i}); } }
              #pragma omp critical
              found.insert(found.end(), mine.begin(), mine.end()); }
            std::sort(found.begin(), found.end()); for (auto [child, parent] : found) { if (stands_for[child] >= 0) continue; int32_t top = parent; while (stands_for[top] >= 0) top = stands_for[top]; if (top != child) stands_for[child] = parent; }
            for (size_t i = 0; i < arrived_at; i++) if (stands_for[i] < 0) kept.push_back((int32_t)i);
        }
        const size_t distinct = kept.size(); while (kept.size() % WIDE) kept.push_back(kept[0]); const size_t wide = kept.size(); reduce_time += now() - began; began = now();
        #pragma omp parallel reduction(+ : value_time, mark_time, pairs_needed, sources)
        {
            vector<Ranks> value(n + 1), here(rows + 1); vector<Mask32> need(n); vector<int32_t> times[WIDE]; const Ranks none = _mm512_set1_epi16((short)NO_RANK);
            #pragma omp for schedule(dynamic)
            for (size_t b = 0; b < wide; b += WIDE) {
                double x = now(); alignas(64) uint16_t in_time[WIDE];
                for (int l = 0; l < WIDE; l++) {
                    const int32_t *from = &table[kept[b + l] * rows]; auto &list = times[l]; list.clear(); for (size_t r = 0; r < rows; r++) if (from[r] < NEVER) list.push_back(from[r]);
                    std::sort(list.begin(), list.end()); list.erase(std::unique(list.begin(), list.end()), list.end()); if (list.size() >= NO_RANK) { fprintf(stderr, "too many different arrivals\n"); exit(1); }
                    for (size_t r = 0; r < rows; r++) ((uint16_t *)&here[r])[l] = from[r] < NEVER ? (uint16_t)(std::lower_bound(list.begin(), list.end(), from[r]) - list.begin()) : NO_RANK;
                    in_time[l] = (uint16_t)list.size();
                }
                int32_t departure = NEVER; Ranks limit = none;                                                  // limit: how many of the target's arrivals lie within 24 hours of the departure
                for (size_t c = n; c-- > 0;) {
                    if (w.crossings[c].ride.departure != departure) { departure = w.crossings[c].ride.departure; for (int l = 0; l < WIDE; l++) while (in_time[l] && times[l][in_time[l] - 1] > departure + DAY) in_time[l]--; limit = _mm512_load_si512(in_time); }
                    Ranks v = slot[c] >= 0 ? here[slot[c]] : none;
                    for (uint32_t e = g.next.first[c]; e < g.next.first[c + 1]; e++) v = _mm512_min_epu16(v, value[g.next.to[e]]);
                    value[c] = _mm512_mask_mov_epi16(v, _mm512_cmpge_epu16_mask(v, limit), none);
                }
                value_time += now() - x; x = now(); std::fill(need.begin(), need.end(), (Mask32)0);
                for (size_t c = 0; c < n; c++) {
                    const Ranks v = value[c]; Mask32 m = _mm512_cmplt_epu16_mask(v, none); if (!m) continue;
                    if (slot[c] >= 0) m &= ~_mm512_cmpeq_epu16_mask(v, here[slot[c]]);               // the region's own rides do the rest
                    if (!m) continue;
                    Mask32 start = m & ~need[c];                                                                                          // is it ever worth taking as the first crossing?
                    if (start && slot_exit[c] >= 0) start &= ~_mm512_cmple_epu16_mask(here[ways + slot_exit[c]], v);
                    for (uint32_t e = g.other.first[c]; start && e < g.other.first[c + 1]; e++) { const int32_t o = g.other.to[e]; const Mask32 better = _mm512_cmple_epu16_mask(value[o], v); if (better && o > (int32_t)c) start &= ~better; }
                    m &= need[c] | start; if (!m) continue; pairs_needed += __builtin_popcount(m); sources += __builtin_popcount(start);
                    const uint32_t from = g.next.first[c], to = g.next.first[c + 1];
                    for (uint32_t e = from; m && e < to; e++) if (marked[e]) { const Mask32 tight = m & _mm512_cmpeq_epu16_mask(value[g.next.to[e]], v); need[g.next.to[e]] |= tight; m &= ~tight; }
                    while (m) { uint32_t best = to; int most = 0; for (uint32_t e = from; e < to; e++) { const int covers = __builtin_popcount(m & _mm512_cmpeq_epu16_mask(value[g.next.to[e]], v)); if (covers > most) { most = covers; best = e; } }
                        if (best == to) { fprintf(stderr, "no way found\n"); exit(1); }
                        marked[best] = 1; const Mask32 tight = m & _mm512_cmpeq_epu16_mask(value[g.next.to[best]], v); need[g.next.to[best]] |= tight; m &= ~tight; }
                }
                mark_time += now() - x;
            }
        }
        batches_done += wide / WIDE; size_t total = 0; for (uint8_t m : marked) total += m;
        printf("region %d: %zu targets (%zu distinct), new pairs %zu (all %zu); so far arrivals %.1f s, reducing %.1f s, values %.1f and marking %.1f core-s for %zu batches\n", target, arrived_at, distinct, total - marks, total, arrivals_time, reduce_time, value_time, mark_time, batches_done); marks = total; fflush(stdout);
    }
    { FILE *f = fopen((string(a[2]) + ".pairs-" + a[3] + a[4]).c_str(), "wb"); for (size_t c = 0; c < n; c++) for (uint32_t e = g.next.first[c]; e < g.next.first[c + 1]; e++) if (marked[e]) { const int32_t pair[2] = {(int32_t)c, g.next.to[e]}; fwrite(pair, 4, 2, f); } fclose(f); }
    printf("needed (ride, target) pairs %.2f M, of them first crossings %.2f M, pairs entry-exit %zu, %.1f s\n", pairs_needed / 1e6, sources / 1e6, marks, now() - t);
}
