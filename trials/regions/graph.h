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
    size_t at = std::lower_bound(s.rides.begin(), s.rides.end(), first, [](const Ride &r, int32_t t) { return r.departure < t; }) - s.rides.begin();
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
// The searches of one region: from every entry the arrows "next" (side 0), for every exit the arrows "other" (side 1). The same searches give the arrivals at every
// station; they go to the file in blocks of sixteen starts, station after station, side 0 first.
static void search_region(const RegionRides &rides, int number, const vector<int32_t> &before, vector<vector<int32_t>> *arrows, int file) {
    const Window &w = rides.w; const Region &region = rides.region; const size_t width = region.stations.size(), blocks = (region.entries.size() + LANES - 1) / LANES;
    #pragma omp parallel
    {
        LocalSearch search(rides); Beaten beaten(w, number); vector<Lanes> arrived(width);
        for (int side = 0; side < 2; side++) {
            const auto &starts = side ? region.exits : region.entries;
            #pragma omp for schedule(dynamic)
            for (size_t s = 0; s < starts.size(); s += LANES) {
                const int count = (int)std::min<size_t>(LANES, starts.size() - s); beaten.clear();
                auto on_exit = [&](int32_t e, Mask who) { for (int l = 0; l < count; l++) if (who >> l & 1 && beaten.keep(e, l)) arrows[side][starts[s + l]].push_back(e); };
                if (side) run_other(search, &starts[s], count, before, on_exit); else search.run(&starts[s], count, 2 * DAY, on_exit);
                for (int l = 0; l < count; l++) arrows[side][starts[s + l]].shrink_to_fit();
                for (size_t i = 0; i < width; i++) arrived[i] = search.state[3 * i + 2];
                const size_t bytes = width * sizeof(Lanes), place = (s / LANES + (side ? blocks : 0)) * bytes; for (size_t done = 0; done < bytes;) { const ssize_t put = pwrite(file, (const char *)arrived.data() + done, bytes - done, place + done); if (put <= 0) { perror("arrivals on disk"); exit(1); } done += put; }
            }
        }
    }
}
static Edges packed(vector<vector<int32_t>> &lists) {
    Edges e; e.first.push_back(0); size_t total = 0; for (auto &l : lists) total += l.size(); if (total >> 32) { fprintf(stderr, "too many arrows\n"); exit(1); } e.to.reserve(total);
    for (auto &l : lists) { e.to.insert(e.to.end(), l.begin(), l.end()); e.first.push_back((uint32_t)e.to.size()); vector<int32_t>().swap(l); } vector<vector<int32_t>>().swap(lists); return e;
}
