// needed.cpp with the results of every region kept in KEEP_REGIONS and taken over when nothing in the region has changed. shared_table.sh takes it when that is set.
// Which pairs "entry -> next exit" does some best journey need? For every station as the target: the best arrival from every crossing ride (backwards over the
// graph), then forwards from the crossing rides that a journey may start with. Usage: needed <dump> <regions.i4> <kind> <ticket>      writes <regions>.pairs-<kind><ticket>
// With KEEP_REGIONS=<folder> the results of every region are kept there and taken over when nothing in the region has changed (then only the calculation over all regions is new).
// Memory: one region at a time, its arrivals in portions of at most PORTION bytes; rides and arrivals lie in nameless files beside the region file.
#include "graph.h"
#include <dirent.h>
#include <memory>
#include <set>
#include <unordered_map>
// Thirty-two targets at once: only the order of the arrivals at a target matters, so each arrival is replaced by its rank among those of that target.
typedef __m512i Ranks; typedef __mmask32 Mask32; static const int WIDE = 32; static const uint16_t NO_RANK = 0xFFFF; static const size_t PORTION = (size_t)1 << 30;
static int nameless_file(const string &base) { string name = base + ".XXXXXX"; const int file = mkstemp(name.data()); if (file < 0) { perror(name.c_str()); exit(1); } unlink(name.c_str()); return file; }
static void read_at(int file, void *to, size_t bytes, size_t place) { for (size_t done = 0; done < bytes;) { const ssize_t got = pread(file, (char *)to + done, bytes - done, place + done); if (got <= 0) { perror("reading from disk"); exit(1); } done += got; } }
static void write_at(int file, const void *from, size_t bytes, size_t place) { for (size_t done = 0; done < bytes;) { const ssize_t put = pwrite(file, (const char *)from + done, bytes - done, place + done); if (put <= 0) { perror("writing to disk"); exit(1); } done += put; } }
struct Batch { size_t place; int32_t region, sizes[WIDE]; };                    // in the region's file: the 32 sorted lists of arrivals, then per entry and exit of the region 32 ranks

// Everything the results of a region depend on, in numbers that mean something inside the region only: if this is as it was, so are the arrows and the arrivals.
struct Fingerprint {
    uint64_t a = 0x9E3779B97F4A7C15ull, b = 0xC2B2AE3D27D4EB4Full; size_t count = 0;
    void add(uint64_t x) { count++; a = (a ^ x) * 0xFF51AFD7ED558CCDull; a ^= a >> 32; b = (b + x) * 0x9FB21C651E98DF25ull; b ^= b >> 29; }
    void add(uint32_t x, uint32_t y) { add((uint64_t)x << 32 | y); }
    string text() { add(count); char t[40]; snprintf(t, sizeof t, "%016llx%016llx", (unsigned long long)a, (unsigned long long)b); return t; }
};
static string fingerprint(const RegionRides &in, const vector<int32_t> &before) {
    const Window &w = in.w; const Region &region = in.region; Fingerprint f; f.add(2); f.add(region.stations.size(), region.entries.size()); f.add(region.exits.size(), in.rides.size());          // 2: version of the files and rules
    for (size_t i = 0; i < region.stations.size(); i++) { for (int mode = 0; mode < 4; mode++) f.add(w.change_rows[4 * w.change_row[region.stations[i]] + mode]); f.add(in.walk_first[i + 1]); }
    for (size_t i = 0; i < in.walk_to.size(); i++) f.add(in.walk_to[i], in.walk_seconds[i]);
    std::unordered_map<int32_t, int32_t> behind;                                                                                     // stations behind the border: only which are the same, and how long a change takes there
    for (size_t i = 0; i < in.rides.size(); i++) { const Ride &r = in.rides[i]; int32_t to = r.to; if (in.exit_at[i] >= 0) to = -1 - behind.emplace(r.to, (int32_t)behind.size()).first->second; f.add(r.from, to); f.add(r.departure, r.arrival); f.add(r.segment, r.board | r.alight << 1 | r.mode << 2); }
    for (int32_t e : region.exits) { const Crossing &c = w.crossings[e]; f.add(before[e], c.next_departure); f.add(w.off(c.ride.to, c.ride.mode), w.extra(c.ride.to)); f.add(in.map[c.ride.segment], behind[c.ride.to]); }
    for (int32_t e : region.entries) { const Crossing &c = w.crossings[e]; f.add(c.ride.departure, c.ride.arrival); f.add(w.local_number[c.ride.to], in.map[c.next_segment]); f.add(c.ride.alight, c.ride.mode); }
    return f.text();
}
// The file of a region: ranks and lists, then arrows (as places among the region's exits) and the table of batches, at the end where these begin.
struct RegionFile { int file = -1; size_t bytes = 0; };
static void append(RegionFile &f, const void *from, size_t bytes) { write_at(f.file, from, bytes, f.bytes); f.bytes += bytes; }
static void store(RegionFile &f, const Region &region, const vector<int32_t> &slot, const vector<vector<int32_t>> *arrows, const Batch *batches, size_t count, size_t kept) {
    const size_t begin = f.bytes; vector<int32_t> all;
    for (int side = 0; side < 2; side++) for (int32_t c : side ? region.exits : region.entries) { all.push_back((int32_t)arrows[side][c].size()); for (int32_t e : arrows[side][c]) all.push_back(slot[e]); }
    const size_t head[4] = {all.size(), count, kept, begin}; append(f, all.data(), 4 * all.size()); append(f, batches, count * sizeof(Batch)); append(f, head, sizeof head);
}
static size_t restore(RegionFile &f, const Region &region, int number, vector<vector<int32_t>> *arrows, vector<Batch> &batches) {
    f.bytes = lseek(f.file, 0, SEEK_END); size_t head[4]; read_at(f.file, head, sizeof head, f.bytes - sizeof head); vector<int32_t> all(head[0]); read_at(f.file, all.data(), 4 * all.size(), head[3]);
    const size_t old = batches.size(); batches.resize(old + head[1]); read_at(f.file, batches.data() + old, head[1] * sizeof(Batch), head[3] + 4 * all.size()); for (size_t b = old; b < batches.size(); b++) batches[b].region = number;
    size_t at = 0; for (int side = 0; side < 2; side++) for (int32_t c : side ? region.exits : region.entries) { auto &list = arrows[side][c]; list.resize(all[at++]); for (int32_t &e : list) e = region.exits[all[at++]]; }
    return head[2];
}

// A station whose arrivals are a rising function of another station's (typically the next stop of a line) needs no link the other one does not need: which stations remain?
static vector<int32_t> remaining(const Window &w, const Region &region, const int32_t *table, size_t rows, size_t from, size_t arrived_at) {
        vector<int32_t> kept;
        vector<int32_t> stands_for(arrived_at, -1); const auto place_of = [&](int32_t station) { const int32_t x = w.local_number[station] - (int32_t)from; return x >= 0 && x < (int32_t)arrived_at ? x : -1; };
        vector<vector<int32_t>> children(arrived_at); vector<vector<std::pair<int32_t, int32_t>>> before_it(arrived_at);
        { vector<int64_t> pairs; for (const Ride &r : region.rides) { const int32_t x = place_of(r.from), y = place_of(r.to); if (x >= 0 && y >= 0 && x != y) pairs.push_back((int64_t)y << 32 | x); } std::sort(pairs.begin(), pairs.end());
          for (size_t i = 0; i < pairs.size();) { size_t j = i; while (j < pairs.size() && pairs[j] == pairs[i]) j++; before_it[pairs[i] >> 32].push_back({(int32_t)(j - i), (int32_t)pairs[i]}); i = j; } }
        for (size_t i = 0; i < arrived_at; i++) { auto &list = before_it[i]; std::sort(list.rbegin(), list.rend()); if (list.size() > 4) list.resize(4); const int32_t g = region.stations[from + i]; int more = 0; for (int32_t f = w.offsets[g]; f < w.offsets[g + 1] && more < 4; f++) { const int32_t x = place_of(w.targets[f]); if (x >= 0 && x != (int32_t)i) { list.push_back({0, x}); more++; } } for (auto &q : list) children[q.second].push_back((int32_t)i); }
        vector<std::pair<int32_t, int32_t>> found;
        #pragma omp parallel
        { vector<uint64_t> keyed(rows); vector<std::pair<int32_t, int32_t>> mine;
          #pragma omp for schedule(dynamic, 16)
          for (size_t i = 0; i < arrived_at; i++) { if (children[i].empty()) continue; const int32_t *a = &table[i * rows]; for (size_t r = 0; r < rows; r++) keyed[r] = (uint64_t)a[r] << 32 | r; std::sort(keyed.begin(), keyed.end());
            for (int32_t child : children[i]) { const int32_t *b = &table[child * rows]; bool good = true; for (size_t r = 1; r < rows && good; r++) { const int32_t x = b[(uint32_t)keyed[r - 1]], y = b[(uint32_t)keyed[r]]; good = keyed[r - 1] >> 32 == keyed[r] >> 32 ? x == y : x <= y; } if (good) mine.push_back({child, (int32_t)i}); } }
          #pragma omp critical
          found.insert(found.end(), mine.begin(), mine.end()); }
        std::sort(found.begin(), found.end()); for (auto [child, parent] : found) { if (stands_for[child] >= 0) continue; int32_t top = parent; while (stands_for[top] >= 0) top = stands_for[top]; if (top != child) stands_for[child] = parent; }
        for (size_t i = 0; i < arrived_at; i++) if (stands_for[i] < 0) kept.push_back((int32_t)i);
        return kept;
}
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
        /*all.to.begin() + all.first[c], */ std::sort(to.begin(), to.end()); std::fill(seen.begin(), seen.end(), 0);
        for (int32_t x : to) { if (seen[x >> 6] >> (x & 63) & 1) continue; lists[c].push_back(x); const uint64_t *of = &reach.bits[x * reach.words]; for (size_t k = x >> 6; k < reach.words; k++) seen[k] |= of[k]; } } }
    return packed(lists);
}
int main(int, char **a) {
    setvbuf(stdout, 0, _IOLBF, 0);
    double t = now(); const Window w = load_window(a[1], a[2], atoi(a[3]), atoi(a[4])); const size_t n = w.crossings.size(); const string base = string(a[2]) + ".arrivals";
    printf("window: %zu rides, %zu crossing, %.1f s\n", w.rides_total, n, now() - t); t = now();
    // First every region by itself: the arrows, and the arrivals at its stations.
    vector<vector<int32_t>> arrows[2]; arrows[0].resize(n); arrows[1].resize(n); const auto before = arrivals_before(w); for (const auto &region : w.regions) region.rides.release();
    vector<RegionFile> files(w.region_count); vector<int32_t> slot(n, -1); for (const auto &region : w.regions) for (size_t i = 0; i < region.exits.size(); i++) slot[region.exits[i]] = (int32_t)i;
    const string folder = getenv("KEEP_REGIONS") ? getenv("KEEP_REGIONS") : "", mark = string("region-") + a[3] + a[4] + "-"; std::set<string> in_use; int reused = 0; size_t distinct = 0; vector<Batch> batches; double search_time = 0, reduce_time = 0;
    for (int number = 0; number < w.region_count; number++) {
        const Region &region = w.regions[number]; const size_t width = region.stations.size(), ways = region.entries.size(), rows = ways + region.exits.size(), blocks = (ways + LANES - 1) / LANES; if (!rows) continue;
        double began = now(); RegionFile &ranked = files[number]; string name, unfinished; const int blocked = nameless_file(base);
        { const RegionRides rides(w, number);
          if (!folder.empty()) { name = mark + fingerprint(rides, before); in_use.insert(name); ranked.file = open((folder + "/" + name).c_str(), O_RDONLY); }
          if (ranked.file >= 0) { distinct += restore(ranked, region, number, arrows, batches); reused++; close(blocked); search_time += now() - began; continue; }
          search_region(rides, number, before, arrows, blocked); }
        if (folder.empty()) ranked.file = nameless_file(base); else { unfinished = folder + "/unfinished-XXXXXX"; ranked.file = mkstemp(unfinished.data()); if (ranked.file < 0) { perror(unfinished.c_str()); exit(1); } }
        search_time += now() - began; began = now(); const size_t batches_before = batches.size(), distinct_before = distinct;
        const size_t portion = std::max<size_t>(1024, PORTION / (4 * rows));
        for (size_t from = 0; from < width; from += portion) {
            const size_t arrived_at = std::min(portion, width - from); std::unique_ptr<int32_t[]> table(new int32_t[arrived_at * rows]);        // per station: from every entry, then for every exit when one stays instead
            for (int side = 0; side < 2; side++) { const size_t starts = side ? region.exits.size() : ways, shift = side ? ways : 0;
                #pragma omp parallel
                { vector<Lanes> arrived(arrived_at);
                  #pragma omp for schedule(dynamic)
                  for (size_t s = 0; s < starts; s += LANES) { read_at(blocked, arrived.data(), arrived_at * sizeof(Lanes), ((s / LANES + (side ? blocks : 0)) * width + from) * sizeof(Lanes));
                    const size_t lanes = std::min<size_t>(LANES, starts - s); for (size_t i = 0; i < arrived_at; i++) memcpy(&table[i * rows + shift + s], &arrived[i], 4 * lanes); } } }
            vector<int32_t> kept = remaining(w, region, table.get(), rows, from, arrived_at); distinct += kept.size(); while (kept.size() % WIDE) kept.push_back(kept[0]);
            const size_t first_batch = batches.size(); batches.resize(first_batch + kept.size() / WIDE);
            #pragma omp parallel
            { vector<Ranks> here(rows); vector<int32_t> list, lists;
              #pragma omp for schedule(dynamic)
              for (size_t b = 0; b < kept.size() / WIDE; b++) {
                Batch &batch = batches[first_batch + b]; batch.region = number; lists.clear();
                for (int l = 0; l < WIDE; l++) {
                    const int32_t *of = &table[kept[b * WIDE + l] * rows]; list.clear(); for (size_t r = 0; r < rows; r++) if (of[r] < NEVER) list.push_back(of[r]);
                    std::sort(list.begin(), list.end()); list.erase(std::unique(list.begin(), list.end()), list.end()); if (list.size() >= NO_RANK) { fprintf(stderr, "too many different arrivals\n"); exit(1); }
                    for (size_t r = 0; r < rows; r++) ((uint16_t *)&here[r])[l] = of[r] < NEVER ? (uint16_t)(std::lower_bound(list.begin(), list.end(), of[r]) - list.begin()) : NO_RANK;
                    batch.sizes[l] = (int32_t)list.size(); lists.insert(lists.end(), list.begin(), list.end());
                }
                const size_t bytes = 4 * lists.size(), ranks = rows * sizeof(Ranks);
                #pragma omp critical
                { batch.place = ranked.bytes; ranked.bytes += bytes + ranks; }
                write_at(ranked.file, lists.data(), bytes, batch.place); write_at(ranked.file, here.data(), ranks, batch.place + bytes);
              } }
        }
        close(blocked);
        if (!folder.empty()) { store(ranked, region, slot, arrows, batches.data() + batches_before, batches.size() - batches_before, distinct - distinct_before); if (rename(unfinished.c_str(), (folder + "/" + name).c_str())) { perror(name.c_str()); exit(1); } }
        reduce_time += now() - began;
    }
    // Kept results of this kind of day that fit no region any more are of no use.
    if (!folder.empty()) if (DIR *d = opendir(folder.c_str())) { vector<string> old; while (const dirent *e = readdir(d)) if (!strncmp(e->d_name, mark.c_str(), mark.size()) && !in_use.count(e->d_name)) old.push_back(e->d_name); closedir(d); for (const string &x : old) unlink((folder + "/" + x).c_str()); printf("regions taken over: %d\n", reused); }
    size_t ranked_bytes = 0; for (const auto &f : files) ranked_bytes += f.bytes;
    Edges next = packed(arrows[0]), other = packed(arrows[1]);
    printf("regions: arrows next %.1f M, other %.1f M; %zu of %d stations as targets; searches %.1f s, arrivals %.1f s, %.1f GB on disk\n", next.to.size() / 1e6, other.to.size() / 1e6, distinct, w.station_count, search_time, reduce_time, ranked_bytes / 1e9);
    if (!getenv("ALL_ARROWS")) { const double x = now(); const Reach reach(next, n); if (!reach.ordered) { fprintf(stderr, "an arrow leads back\n"); exit(1); } const double y = now(); Edges fewer = reduced(next, reach), others = reduced(other, reach);
        printf("arrows that no detour replaces: next %.2f M, other %.2f M; reach %.1f s, leaving out %.1f s, %.2f GB\n", fewer.to.size() / 1e6, others.to.size() / 1e6, y - x, now() - y, reach.bits.size() * 8 / 1e9); std::swap(next, fewer); std::swap(other, others); }
    // Then every batch of targets over the whole graph.
    vector<uint8_t> marked(next.to.size(), 0); double value_time = 0, mark_time = 0, began = now(); size_t pairs_needed = 0, sources = 0, batches_done = 0; uint64_t value_sum = 0, start_sum = 0;
    vector<int32_t> slot_in(n), slot_out(n); for (const auto &region : w.regions) { for (size_t i = 0; i < region.entries.size(); i++) slot_in[region.entries[i]] = (int32_t)i; for (size_t i = 0; i < region.exits.size(); i++) slot_out[region.exits[i]] = (int32_t)(region.entries.size() + i); }
    #pragma omp parallel reduction(+ : value_time, mark_time, pairs_needed, sources)
    {
            vector<Ranks> value(n + 1), here; vector<Mask32> need(n); vector<int32_t> times[WIDE]; const Ranks none = _mm512_set1_epi16((short)NO_RANK);
            #pragma omp for schedule(dynamic)
            for (size_t b = 0; b < batches.size(); b++) {
                double x = now(); alignas(64) uint16_t in_time[WIDE]; const Batch &batch = batches[b]; const int32_t target = batch.region; const Region &region = w.regions[target]; size_t place = batch.place;
                for (int l = 0; l < WIDE; l++) { times[l].resize(batch.sizes[l]); read_at(files[target].file, times[l].data(), 4 * times[l].size(), place); place += 4 * times[l].size(); in_time[l] = (uint16_t)batch.sizes[l]; }
                here.resize(region.entries.size() + region.exits.size()); read_at(files[target].file, here.data(), here.size() * sizeof(Ranks), place);
                int32_t departure = NEVER; Ranks limit = none;                                                  // limit: how many of the target's arrivals lie within 24 hours of the departure
                for (size_t c = n; c-- > 0;) {
                    if (w.crossings[c].ride.departure != departure) { departure = w.crossings[c].ride.departure; for (int l = 0; l < WIDE; l++) while (in_time[l] && times[l][in_time[l] - 1] > departure + DAY) in_time[l]--; limit = _mm512_load_si512(in_time); }
                    Ranks v = w.crossings[c].to_region == target ? here[slot_in[c]] : none;
                    for (uint32_t e = next.first[c]; e < next.first[c + 1]; e++) v = _mm512_min_epu16(v, value[next.to[e]]);
                    value[c] = _mm512_mask_mov_epi16(v, _mm512_cmpge_epu16_mask(v, limit), none);
                }
                { uint64_t h = 1469598103934665603ull * (b + 1), g = h; for (size_t c = 0; c < n; c++) { const uint64_t *p = (const uint64_t *)&value[c]; for (int k = 0; k < 8; k++) h = (h ^ p[k]) * 0xFF51AFD7ED558CCDull, h ^= h >> 32;
                    const Ranks v = value[c]; Mask32 start = _mm512_cmplt_epu16_mask(v, none); if (w.crossings[c].to_region == target) start &= ~_mm512_cmpeq_epu16_mask(v, here[slot_in[c]]); if (start && w.crossings[c].from_region == target) start &= ~_mm512_cmple_epu16_mask(here[slot_out[c]], v);
                    for (uint32_t e = other.first[c]; start && e < other.first[c + 1]; e++) if (other.to[e] > (int32_t)c) start &= ~_mm512_cmple_epu16_mask(value[other.to[e]], v); g = (g ^ start) * 0xFF51AFD7ED558CCDull; g ^= g >> 32; }
                  #pragma omp atomic
                  value_sum += h;
                  #pragma omp atomic
                  start_sum += g;
                } continue; std::fill(need.begin(), need.end(), (Mask32)0);
                for (size_t c = 0; c < n; c++) {
                    const Ranks v = value[c]; Mask32 m = _mm512_cmplt_epu16_mask(v, none); if (!m) continue;
                    if (w.crossings[c].to_region == target) m &= ~_mm512_cmpeq_epu16_mask(v, here[slot_in[c]]);               // the region's own rides do the rest
                    if (!m) continue;
                    Mask32 start = m & ~need[c];                                                                                          // is it ever worth taking as the first crossing?
                    if (start && w.crossings[c].from_region == target) start &= ~_mm512_cmple_epu16_mask(here[slot_out[c]], v);
                    for (uint32_t e = other.first[c]; start && e < other.first[c + 1]; e++) { const int32_t o = other.to[e]; const Mask32 better = _mm512_cmple_epu16_mask(value[o], v); if (better && o > (int32_t)c) start &= ~better; }
                    m &= need[c] | start; if (!m) continue; pairs_needed += __builtin_popcount(m); sources += __builtin_popcount(start);
                    const uint32_t from = next.first[c], to = next.first[c + 1];
                    for (uint32_t e = from; m && e < to; e++) if (marked[e]) { const Mask32 tight = m & _mm512_cmpeq_epu16_mask(value[next.to[e]], v); need[next.to[e]] |= tight; m &= ~tight; }
                    while (m) { uint32_t best = to; int most = 0; for (uint32_t e = from; e < to; e++) { const int covers = __builtin_popcount(m & _mm512_cmpeq_epu16_mask(value[next.to[e]], v)); if (covers > most) { most = covers; best = e; } }
                        if (best == to) { fprintf(stderr, "no way found\n"); exit(1); }
                        marked[best] = 1; const Mask32 tight = m & _mm512_cmpeq_epu16_mask(value[next.to[best]], v); need[next.to[best]] |= tight; m &= ~tight; }
                }
                mark_time += now() - x;
                #pragma omp critical
                if (++batches_done % 2000 == 0) printf("%zu of %zu batches, %.1f s\n", batches_done, batches.size(), now() - began);
            }
    }
    printf("all values %016lx, all starts %016lx\n", value_sum, start_sum); return 0;
    size_t marks = 0;
    { const string name = string(a[2]) + ".pairs-" + a[3] + a[4]; FILE *f = fopen(name.c_str(), "wb"); if (!f) { perror(name.c_str()); exit(1); } for (size_t c = 0; c < n; c++) for (uint32_t e = next.first[c]; e < next.first[c + 1]; e++) if (marked[e]) { const int32_t pair[2] = {(int32_t)c, next.to[e]}; fwrite(pair, 4, 2, f); } if (fclose(f)) { perror(name.c_str()); exit(1); } }
    printf("needed (ride, target) pairs %.2f M, of them first crossings %.2f M, pairs entry-exit %zu; values %.1f and marking %.1f core-s, %.1f s; everything %.1f s\n", pairs_needed / 1e6, sources / 1e6, marks, value_time, mark_time, now() - began, now() - t);
}
