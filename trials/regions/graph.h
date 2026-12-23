// The graph over crossing rides, and for one target region the arrivals at its stations.
#pragma once
#include "local.h"
#include <omp.h>
// next: from a crossing ride to the exits of the region it enters that it can still catch. other: for whoever stands ready for a crossing ride (or
// sits in its trip) the other exits of the region it leaves that can be caught instead. Beaten exits are left out.
struct Edges { vector<uint32_t> first; vector<int32_t> to; };
struct Graph { Edges next, other; };

// Starts for "other": the traveller is ready at the departure station of an exit, no sooner than both those who board there and those who sit in the trip could be.
template <class OnExit> static void run_other(LocalSearch &s, const int32_t *exits, int count, const vector<int32_t> &before, OnExit on_exit) {
    s.clear(); const Window &w = s.w; int32_t begin[LANES], limit_of[LANES], first = NEVER, last = 0; alignas(64) int32_t limit[LANES] = {0};
    for (int l = 0; l < count; l++) {
        const Ride &r = w.crossings[exits[l]].ride; begin[l] = r.departure; limit_of[l] = limit[l] = std::min(r.departure + DAY, 2 * DAY); first = std::min(first, begin[l]); last = std::max(last, limit_of[l]);
    }
    const Lanes limits = _mm512_load_si512(limit);
    // Starts are in the order of departure; each comes in when its exit leaves, so nothing earlier can be caught.
    auto enter = [&](int l) {
        const Ride &r = w.crossings[exits[l]].ride; const int32_t extra = w.extra(r.from), just = r.departure - w.off(r.from, r.mode);
        // Whoever boards here is ready for this kind of vehicle by "just". For the other kinds nothing better is known: after a long walk one is ready for trains and for the rest at the same moment.
        int32_t ready = r.board ? just : -NEVER, ready_train = r.board ? just + (r.mode == 2 ? 0 : extra) : -NEVER;
        const int32_t arrived = before[exits[l]];                                       // when its trip arrives here: -1 it starts here, NEVER nobody may get off
        if (arrived == NEVER || (!r.board && arrived < 0)) return;
        if (arrived >= 0) { const int32_t off = arrived + w.off(r.from, r.mode) + (r.mode == 2 ? extra : 0); ready = std::max(ready, off); ready_train = std::max(ready_train, off + extra); }
        const int32_t station = w.local_number[r.from]; const Mask m = (Mask)(1 << l); Lanes *x = &s.state[3 * station];
        x[1] = _mm512_mask_min_epi32(x[1], m, x[1], _mm512_set1_epi32(ready)); x[0] = _mm512_mask_min_epi32(x[0], m, x[0], _mm512_set1_epi32(ready_train)); x[2] = _mm512_mask_min_epi32(x[2], m, x[2], _mm512_set1_epi32(r.departure));
    };
    int entered = 0;
    s.steps++; size_t at = std::lower_bound(s.rides.begin(), s.rides.end(), first, [](const Ride &r, int32_t t) { return r.departure < t; }) - s.rides.begin();
    for (; at < s.rides.size(); at++) {
        const Ride &r = s.rides[at]; if (r.departure > last) break;
        while (entered < count && begin[entered] <= r.departure) enter(entered++);
        Mask who = s.seated[r.segment]; const Lanes departure = _mm512_set1_epi32(r.departure);
        if (r.board && who != 0xFFFF) who |= _mm512_cmple_epi32_mask(_mm512_add_epi32(s.state[3 * r.from + (r.mode == 2 ? 0 : 1)], _mm512_set1_epi32(w.off(s.region.stations[r.from], r.mode))), departure);
        if (!who) continue;
        if (s.exit_at[at] >= exits[0]) for (int l = 0; l < count; l++) if (s.exit_at[at] == exits[l]) who &= (Mask)~(1 << l);                          // not the exit itself
        s.seated[r.segment] = who; who &= _mm512_cmple_epi32_mask(_mm512_set1_epi32(r.arrival), limits); if (!who) continue;
        if (s.exit_at[at] >= 0) { on_exit(s.exit_at[at], who); continue; }
        if (r.alight) s.get_off(r.to, s.region.stations[r.to], r.mode, _mm512_set1_epi32(r.arrival), who);
    }
}
// Per exit: when its trip arrives at its departure station (-1: it starts there, NEVER: nobody may get off there).
static vector<int32_t> arrivals_before(const Window &w) {
    vector<int32_t> last(w.segment_count, -1), before(w.crossings.size());
    for (const auto &region : w.regions) for (const Ride &r : region.rides) last[r.segment] = r.alight ? r.arrival : NEVER;
    vector<int32_t> crossing_into(w.segment_count, -1); for (const auto &c : w.crossings) crossing_into[c.next_segment] = c.number;
    for (const auto &c : w.crossings) { before[c.number] = last[c.ride.segment]; if (before[c.number] == -1 && crossing_into[c.ride.segment] >= 0) { const Ride &r = w.crossings[crossing_into[c.ride.segment]].ride; before[c.number] = r.alight ? r.arrival : NEVER; } }
    return before;
}
// Keeps, per start and stretch, the exits that are not beaten by an earlier one of the same kind of vehicle over the same stretch from which one can still change into them behind the border.
struct Beaten {
    const Window &w; vector<int32_t> group, best; int groups = 0;
    Beaten(const Window &window, int number) : w(window), group(window.crossings.size(), -1) {
        vector<std::pair<int64_t, int32_t>> pairs; for (int32_t e : w.regions[number].exits) pairs.push_back({((int64_t)w.crossings[e].ride.from * w.station_count + w.crossings[e].ride.to) * 3 + w.crossings[e].ride.mode, e});
        std::sort(pairs.begin(), pairs.end()); for (size_t p = 0; p < pairs.size(); p++) { if (!p || pairs[p].first != pairs[p - 1].first) groups++; group[pairs[p].second] = groups - 1; }
        best.resize((size_t)groups * LANES);
    }
    void clear() { std::fill(best.begin(), best.end(), NEVER); }
    inline bool keep(int32_t e, int lane) {
        const Crossing &c = w.crossings[e]; int32_t &b = best[(size_t)group[e] * LANES + lane]; const int change = 2 * w.off(c.ride.to, c.ride.mode) + 2 * w.extra(c.ride.to);
        if (c.next_departure >= 0 && b <= c.ride.arrival && b + change <= c.next_departure) return false;
        if (c.ride.alight && c.ride.arrival < b) b = c.ride.arrival;
        return true;
    }
};
static vector<int> largest_first(const Window &w) { vector<int> order(w.region_count); std::iota(order.begin(), order.end(), 0); std::sort(order.begin(), order.end(), [&](int x, int y) { return w.regions[x].rides.size() * w.regions[x].entries.size() > w.regions[y].rides.size() * w.regions[y].entries.size(); }); return order; }
// The same searches also give the arrivals at every station of the region. They are put on disk (one file per region and side, blocks of sixteen starts, station after
// station) and read again when the region's stations are the destinations; for all of Germany's neighbours this is about 15 GB for a while.
static string arrivals_file(const string &base, int region, int side) { return base + ".arrivals-" + std::to_string(region) + "-" + std::to_string(side); }
static Graph build_graph(const Window &w, const string &base) {
    const size_t n = w.crossings.size(); vector<vector<int32_t>> next(n), other(n); const auto before = arrivals_before(w); const auto order = largest_first(w);
    #pragma omp parallel for schedule(dynamic)
    for (int task = 0; task < 2 * w.region_count; task++) {
        const int number = order[task / 2]; vector<int32_t> map(w.segment_count, -1); LocalSearch search(w, number, map); Beaten beaten(w, number); const bool entering = task % 2 == 0;
        const auto &starts = entering ? w.regions[number].entries : w.regions[number].exits;
        const string name = arrivals_file(base, number, !entering); FILE *file = fopen(name.c_str(), "wb"); if (!file) { perror(name.c_str()); exit(1); } vector<Lanes> arrived(w.regions[number].stations.size());
        for (size_t s = 0; s < starts.size(); s += LANES) {
            const int count = (int)std::min<size_t>(LANES, starts.size() - s); beaten.clear();
            auto on_exit = [&](int32_t e, Mask who) { for (int l = 0; l < count; l++) if (who >> l & 1 && beaten.keep(e, l)) (entering ? next : other)[starts[s + l]].push_back(e); };
            if (entering) search.run(&starts[s], count, map, 2 * DAY, on_exit); else run_other(search, &starts[s], count, before, on_exit);
            for (size_t i = 0; i < arrived.size(); i++) arrived[i] = search.state[3 * i + 2];
            if (fwrite(arrived.data(), sizeof(Lanes), arrived.size(), file) != arrived.size()) { perror(name.c_str()); exit(1); }
        }
        if (fclose(file)) { perror(name.c_str()); exit(1); }
    }
    Graph g; for (int side = 0; side < 2; side++) { auto &lists = side ? other : next; Edges &e = side ? g.other : g.next; e.first.push_back(0); size_t total = 0; for (auto &l : lists) total += l.size(); e.to.reserve(total); for (auto &l : lists) { e.to.insert(e.to.end(), l.begin(), l.end()); e.first.push_back((uint32_t)e.to.size()); vector<int32_t>().swap(l); } }
    return g;
}

// The graph from a file, or built and kept there.
static Graph graph_of(const Window &w, const string &file, const string &base) {
    Graph g; Edges *sides[2] = {&g.next, &g.other}; FILE *f = fopen(file.c_str(), "rb"); uint64_t counts[3] = {0};
    if (f && fread(counts, 8, 3, f) == 3 && counts[0] == w.crossings.size()) { bool good = true; for (int s = 0; s < 2; s++) { sides[s]->first.resize(counts[0] + 1); sides[s]->to.resize(counts[1 + s]); good &= fread(sides[s]->first.data(), 4, counts[0] + 1, f) == counts[0] + 1; good &= fread(sides[s]->to.data(), 4, counts[1 + s], f) == counts[1 + s]; } fclose(f); if (good) return g; }
    g = build_graph(w, base); f = fopen(file.c_str(), "wb"); counts[0] = w.crossings.size(); counts[1] = g.next.to.size(); counts[2] = g.other.to.size(); fwrite(counts, 8, 3, f); for (auto *e : sides) { fwrite(e->first.data(), 4, e->first.size(), f); fwrite(e->to.data(), 4, e->to.size(), f); } fclose(f); return g;
}
