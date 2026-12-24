// From the needed pairs "entry -> next exit" to the rides of the shared table: for each pair a way through the region that still catches the exit and needs as few
// new rides as possible. Only rides at whose start one boards or at whose end one gets off count; those in between are only sat through (the trip carries on).
// Usage: choose <dump> <regions.i4> <kind> <ticket> <marks folder>    reads <regions>.pairs-<kind><ticket>; reads, if there, and writes marks-<kind>[-ticket]: one byte
// per ride of that kind of day (0 not in the table, 1 chosen, 2 crossing), for all kinds of day the window looks at.
// Lane k of the sixteen: the earliest arrival with at most k new rides; the last one with any number, so that every pair "needed" found has a way here.
#include "keep.h"
int main(int count, char **a) {
    setvbuf(stdout, 0, _IOLBF, 0); double t = now(); const Window w = load_window(a[1], a[2], atoi(a[3]), atoi(a[4])); const string end = string(a[3]) + a[4];
    const auto pairs = read_file<int32_t>(string(a[2]) + ".pairs-" + end); const size_t n = w.crossings.size(); vector<uint32_t> first(n + 1, 0); for (size_t i = 0; i < pairs.size(); i += 2) first[pairs[i] + 1]++; for (size_t c = 0; c < n; c++) first[c + 1] += first[c];
    // One mark per ride of a kind of day, shared by the copies that read the same day.
    int day_of_copy[3]; vector<vector<uint8_t>> chosen(3); for (int c = 0; c < 3; c++) { day_of_copy[c] = c; for (int o = 0; o < c; o++) if (w.kinds[o] == w.kinds[c]) { day_of_copy[c] = day_of_copy[o]; break; } if (day_of_copy[c] == c) chosen[c].assign(read_stream<uint8_t>(a[1], w.kinds[c], "hop_flags").size(), 0); }
    const auto marks_file = [&](int c) { return string(a[5]) + "/marks-" + w.kinds[c] + (atoi(a[4]) ? "-ticket" : ""); };
    for (int c = 0; c < 3; c++) if (day_of_copy[c] == c) { auto old = read_file<uint8_t>(marks_file(c), true); if (old.empty()) continue; if (old.size() != chosen[c].size()) { fprintf(stderr, "%s does not fit the timetable\n", marks_file(c).c_str()); exit(1); } chosen[c].swap(old); }      // go on from the marks there are, of other kinds of day or of an earlier run
    size_t crossing = 0; for (const auto &c : w.crossings) { uint8_t &m = chosen[day_of_copy[c.ride.copy]][c.ride.source]; crossing += !m; m = 2; }
    vector<int> order(w.region_count); std::iota(order.begin(), order.end(), 0); vector<size_t> work(w.region_count, 0); for (size_t i = 0; i < pairs.size(); i += 2) work[w.crossings[pairs[i]].to_region]++; std::sort(order.begin(), order.end(), [&](int x, int y) { return work[x] > work[y]; });
    size_t scanned = 0, all_failed = 0, passes = 0, all_legs = 0; t = now();
    // With KEEP_REGIONS the chosen rides of every region are kept too. Where nothing has changed inside a region they are in the table from the start, and only what is missing is added.
    // Rides no longer needed stay in then: the table remains exact but can grow a little from update to update, until a full run.
    const string folder = getenv("KEEP_REGIONS") ? getenv("KEEP_REGIONS") : "", mark = "rides-" + end + "-"; std::set<string> in_use; const auto before = folder.empty() ? vector<int32_t>() : arrivals_before(w); size_t taken = 0;
    for (int i = 0; i < w.region_count; i++) {
        const int number = order[i]; const RegionRides s(w, number); const auto &map = s.map; const auto &region = w.regions[number];
        auto mark_of = [&](const Ride &r) -> uint8_t & { return chosen[day_of_copy[r.copy]][r.source]; };
        string kept; if (!folder.empty() && work[number]) { kept = mark + fingerprint(s, before); in_use.insert(kept); for (int32_t x : read_file<int32_t>(folder + "/" + kept, true)) if (x >= 0 && x < (int32_t)s.rides.size() && !mark_of(s.rides[x])) { mark_of(s.rides[x]) = 1; taken++; } }
        // The rides that are in the table already, as bits in the order of departure, so that a pair which needs nothing new is recognised quickly.
        vector<uint64_t> present(s.rides.size() / 64 + 1, 0); vector<int32_t> same(s.rides.size()); { vector<int32_t> by(s.rides.size()); std::iota(by.begin(), by.end(), 0); auto key = [&](int32_t x) { return std::make_pair(day_of_copy[s.rides[x].copy], s.rides[x].source); }; std::sort(by.begin(), by.end(), [&](int32_t x, int32_t y) { return key(x) < key(y); });
            for (size_t x = 0; x < by.size();) { size_t y = x; while (y < by.size() && key(by[y]) == key(by[x])) y++; for (size_t z = x; z < y; z++) same[by[z]] = by[z + 1 < y ? z + 1 : x]; x = y; } }
        auto set_present = [&](int32_t x) { int32_t y = x; do { __atomic_fetch_or(&present[y >> 6], 1ull << (y & 63), __ATOMIC_RELAXED); y = same[y]; } while (y != x); };
        for (size_t x = 0; x < s.rides.size(); x++) if (s.exit_at[x] >= 0 || mark_of(s.rides[x])) present[x >> 6] |= 1ull << (x & 63);
        size_t wanted_here = 0; for (int32_t c : region.entries) wanted_here += first[c + 1] - first[c];
        // Threads mark rides while others look, so a way counted as there may be missing a ride. Passes go on until one finds every pair with the rides of the table alone.
        for (int pass = 1; wanted_here; pass++) {
        size_t free_pairs = 0, legs = 0, failed = 0;
        #pragma omp parallel reduction(+ : scanned, free_pairs, legs, failed)
        {
        vector<Lanes> state(3 * region.stations.size(), _mm512_set1_epi32(NEVER)); vector<Mask> seated(s.segments, 0);        // the region's rides are shared, the state of the search is each thread's own
        struct Parents { int32_t ride[LANES]; }; vector<Parents> came(3 * region.stations.size()), boarded(s.segments);              // per station row: the ride one got off; per segment: the ride one boarded
        const Lanes never = _mm512_set1_epi32(NEVER); vector<int32_t> touched, touched_segments; vector<uint8_t> is_touched(region.stations.size(), 0);
        auto touch = [&](int32_t station) { if (!is_touched[station]) { is_touched[station] = 1; touched.push_back(station); } };
        auto shifted = [&](Lanes x) { const Lanes y = _mm512_alignr_epi32(x, never, 15); return _mm512_mask_min_epi32(y, 0x8000, y, x); };   // lane k gets what lane k - 1 has: one more new ride; the last lane keeps its own, it stands for fifteen and more
        vector<int32_t> quick(3 * region.stations.size(), NEVER), quick_touched; vector<uint8_t> quick_seat(s.segments, 0); vector<int32_t> quick_segments;
        auto drop_reached = [&](int32_t c, vector<int32_t> &wanted) {                              // takes away the exits one catches with the rides of the table
            for (int32_t x : quick_touched) quick[x] = NEVER; quick_touched.clear(); for (int32_t x : quick_segments) quick_seat[x] = 0; quick_segments.clear();
            const Crossing &entry = w.crossings[c]; const int32_t last = w.crossings[wanted.back()].ride.departure;
            auto put = [&](int32_t where, int32_t v) { if (v < quick[where]) { if (quick[where] == NEVER) quick_touched.push_back(where); quick[where] = v; } };
            auto off = [&](const Ride &r, int32_t station, int32_t global) { const int part = w.off(global, r.mode), x = r.mode == 2 ? s.extra[station] : 0; put(3 * station, r.arrival + part + x + s.extra[station]); put(3 * station + 1, r.arrival + part + x);
                for (int32_t f = s.walk_first[station]; f < s.walk_first[station + 1]; f++) { const int walk = s.walk_seconds[f], xn = s.extra[s.walk_to[f]]; put(3 * s.walk_to[f], r.arrival + part + std::max(walk, x + xn)); put(3 * s.walk_to[f] + 1, r.arrival + part + std::max(walk, x)); } };
            auto sit = [&](int32_t segment) { quick_seat[segment] = 1; quick_segments.push_back(segment); };
            sit(map[entry.next_segment]); if (entry.ride.alight) off(entry.ride, w.local_number[entry.ride.to], entry.ride.to);
            size_t at = std::lower_bound(s.rides.begin(), s.rides.end(), entry.ride.arrival, [](const Ride &r, int32_t x) { return r.departure < x; }) - s.rides.begin(); vector<int32_t> left; size_t next = 0;
            for (size_t word = at >> 6; word < present.size() && next < wanted.size(); word++) { uint64_t bits = present[word]; if (word == at >> 6) bits &= ~0ull << (at & 63);
                for (; bits; bits &= bits - 1) { const size_t x = 64 * word + __builtin_ctzll(bits); const Ride &r = s.rides[x]; if (r.departure > last) { word = present.size(); break; }
                    bool in = quick_seat[r.segment]; if (!in && r.board && quick[3 * r.from + (r.mode == 2 ? 0 : 1)] < NEVER && quick[3 * r.from + (r.mode == 2 ? 0 : 1)] + w.off(region.stations[r.from], r.mode) <= r.departure) { in = true; sit(r.segment); }
                    if (s.exit_at[x] >= 0) { while (next < wanted.size() && wanted[next] < s.exit_at[x]) left.push_back(wanted[next++]); if (next < wanted.size() && wanted[next] == s.exit_at[x]) { if (!in) left.push_back(wanted[next]); else free_pairs++; next++; } continue; }
                    if (in && r.alight) off(r, r.to, region.stations[r.to]); } }
            while (next < wanted.size()) left.push_back(wanted[next++]);
            wanted.swap(left);
        };
        #pragma omp for schedule(dynamic, 16)
        for (size_t place = 0; place < region.entries.size(); place++) {
            const int32_t c = region.entries[place];
            if (first[c] == first[c + 1]) continue;
            vector<int32_t> wanted; for (uint32_t p = first[c]; p < first[c + 1]; p++) wanted.push_back(pairs[2 * p + 1]); std::sort(wanted.begin(), wanted.end()); drop_reached(c, wanted); if (wanted.empty()) continue;
            for (int32_t x : touched) { is_touched[x] = 0; for (int row = 0; row < 3; row++) state[3 * x + row] = never; } touched.clear(); for (int32_t x : touched_segments) seated[x] = 0; touched_segments.clear();
            const Crossing &entry = w.crossings[c]; const int32_t last = w.crossings[wanted.back()].ride.departure;
            auto get_off = [&](const Ride &r, int32_t station, int32_t global, Lanes arrival, int32_t from) {
                const int part = w.off(global, r.mode), x = r.mode == 2 ? s.extra[station] : 0;
                auto put = [&](int32_t where, int row, int more) { const Lanes v = _mm512_mask_add_epi32(never, _mm512_cmplt_epi32_mask(arrival, never), arrival, _mm512_set1_epi32(more)); Lanes &old = state[3 * where + row]; const Mask better = _mm512_cmplt_epi32_mask(v, old); if (!better) return; touch(where); old = _mm512_mask_mov_epi32(old, better, v); _mm512_mask_storeu_epi32(came[3 * where + row].ride, better, _mm512_set1_epi32(from)); };
                put(station, 0, part + x + s.extra[station]); put(station, 1, part + x);
                for (int32_t f = s.walk_first[station]; f < s.walk_first[station + 1]; f++) { const int walk = s.walk_seconds[f], xn = s.extra[s.walk_to[f]]; put(s.walk_to[f], 0, part + std::max(walk, x + xn)); put(s.walk_to[f], 1, part + std::max(walk, x)); }
            };
            const int32_t start = map[entry.next_segment]; seated[start] = 0xFFFF; touched_segments.push_back(start); _mm512_storeu_si512(boarded[start].ride, _mm512_set1_epi32(-1));
            if (entry.ride.alight) get_off(entry.ride, w.local_number[entry.ride.to], entry.ride.to, _mm512_set1_epi32(entry.ride.arrival), -1);
            size_t at = std::lower_bound(s.rides.begin(), s.rides.end(), entry.ride.arrival, [](const Ride &r, int32_t x) { return r.departure < x; }) - s.rides.begin(), next = 0; vector<std::pair<int32_t, int>> exits;     // position of the exit, lane
            for (; at < s.rides.size() && next < wanted.size(); at++) {
                const Ride &r = s.rides[at]; if (r.departure > last) break; scanned++;
                const bool exit = s.exit_at[at] >= 0, has = exit || mark_of(r); Mask who = seated[r.segment];
                if (r.board && who != 0xFFFF) { Lanes ready = state[3 * r.from + (r.mode == 2 ? 0 : 1)]; if (!has) ready = shifted(ready); const Mask on = _mm512_cmple_epi32_mask(_mm512_add_epi32(ready, _mm512_set1_epi32(w.off(region.stations[r.from], r.mode))), _mm512_set1_epi32(r.departure)) & ~who;
                    if (on) { if (!who) touched_segments.push_back(r.segment); _mm512_mask_storeu_epi32(boarded[r.segment].ride, on, _mm512_set1_epi32((int32_t)at)); who |= on; seated[r.segment] = who; } }
                if (exit) { while (next < wanted.size() && wanted[next] < s.exit_at[at]) { failed++; next++; } if (next < wanted.size() && wanted[next] == s.exit_at[at]) { if (who) exits.push_back({(int32_t)at, __builtin_ctz(who)}); else failed++; next++; } continue; }
                if (who && r.alight) {                                                          // getting off costs a new ride, unless the ride is there already or was boarded right here
                    Lanes arrival = _mm512_mask_mov_epi32(never, who, _mm512_set1_epi32(r.arrival));
                    if (!has) { const Mask here = _mm512_mask_cmpeq_epi32_mask(who, _mm512_loadu_si512(boarded[r.segment].ride), _mm512_set1_epi32((int32_t)at)); arrival = _mm512_min_epi32(shifted(arrival), _mm512_mask_mov_epi32(never, here, _mm512_set1_epi32(r.arrival))); }
                    get_off(r, r.to, region.stations[r.to], arrival, (int32_t)at);
                }
            }
            failed += wanted.size() - next;
            // back along the way: the exit's boarding, the ride one got off before, that trip's boarding, and so on
            for (auto [exit, lane] : exits) {
                if (lane == 0) free_pairs++; int32_t segment = s.rides[exit].segment; int k = lane;
                for (int guard = 0; guard < 64; guard++) {
                    const int32_t on = boarded[segment].ride[k]; if (on < 0) break; const Ride &r = s.rides[on]; const bool has = s.exit_at[on] >= 0 || mark_of(r);
                    // the lane the boarding came from: the lowest lane whose state still allows it (marks only grow, so this never asks for more than was counted)
                    const Lanes ready = _mm512_add_epi32(state[3 * r.from + (r.mode == 2 ? 0 : 1)], _mm512_set1_epi32(w.off(region.stations[r.from], r.mode))); const Mask fits = _mm512_cmple_epi32_mask(ready, _mm512_set1_epi32(r.departure)); k = __builtin_ctz(fits | 0x10000);
                    if (k > 15) { failed++; break; }
                    if (!has) { mark_of(r) = 1; set_present(on); legs++; }
                    const int32_t off = came[3 * r.from + (r.mode == 2 ? 0 : 1)].ride[k]; if (off < 0) break; const Ride &o = s.rides[off]; if (!mark_of(o)) { mark_of(o) = 1; set_present(off); legs++; }
                    // in which lane was one seated there? the lowest that is seated and boarded no later
                    segment = o.segment; k = 0; while (k < 15 && (!(seated[segment] >> k & 1) || boarded[segment].ride[k] > off)) k++;
                }
            }
        }
        }
        all_failed += failed; all_legs += legs; passes = std::max<size_t>(passes, pass);
        if (!failed && !legs && free_pairs == wanted_here) break;
        if (pass > 1) printf("region %d, pass %d: %zu of %zu pairs with the table alone, %zu failed, %zu rides added\n", number, pass, free_pairs, wanted_here, failed, legs);
        if (pass == 8) { fprintf(stderr, "region %d: pairs are still missing after eight passes\n", number); exit(1); }
        }
        if (!kept.empty()) {
            vector<int32_t> list; for (size_t x = 0; x < s.rides.size(); x++) if (s.exit_at[x] < 0 && mark_of(s.rides[x])) list.push_back((int32_t)x);
            string name = folder + "/unfinished-XXXXXX"; const int file = mkstemp(name.data()); if (file < 0 || write(file, list.data(), 4 * list.size()) != (ssize_t)(4 * list.size()) || close(file) || rename(name.c_str(), (folder + "/" + kept).c_str())) { perror(name.c_str()); exit(1); }
        }
    }
    printf("%zu pairs, %zu rides added, %zu pairs missed at first, at most %zu passes; %.2f G steps, %.1f s\n", pairs.size() / 2, all_legs, all_failed, passes, scanned / 1e9, now() - t);
    if (!folder.empty()) { remove_others(folder, mark, in_use); printf("rides taken over: %zu\n", taken); }
    size_t total = 0, all = 0; for (int c = 0; c < 3; c++) if (day_of_copy[c] == c) { for (uint8_t m : chosen[c]) total += m > 0; all += chosen[c].size(); FILE *f = fopen(marks_file(c).c_str(), "wb"); if (!f) { perror(marks_file(c).c_str()); exit(1); } fwrite(chosen[c].data(), 1, chosen[c].size(), f); fclose(f); }
    printf("checked: every pair is there; rides in the table %zu (%zu of them crossing, new) = %.3f%% of %zu\n", total, crossing, 100.0 * total / all, all);
}
