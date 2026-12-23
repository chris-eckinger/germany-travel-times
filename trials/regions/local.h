// Plain earliest-arrival searches inside one region, sixteen starts at once. A start is a crossing ride that enters the region:
// the traveller sits in it. The rules are those of engine.c (getting-off and boarding parts, extras at large stations, walks).
#pragma once
#include "window.h"
#include <immintrin.h>
static const int LANES = 16; typedef __m512i Lanes; typedef __mmask16 Mask;

// The rides that leave the stations of a region, crossing ones included, with local numbers. Shared by all threads.
struct RegionRides {
    const Window &w; const Region &region; vector<Ride> rides; vector<int32_t> exit_at;                 // exit_at: number of the crossing ride or -1
    vector<int32_t> walk_first, walk_to, walk_seconds, extra, map; int32_t segments = 0;                // map: segment -> its number here, or -1
    RegionRides(const Window &window, int number) : w(window), region(window.regions[number]), map(window.segment_count, -1) {
        auto local = [&](int32_t segment) { if (map[segment] < 0) map[segment] = segments++; return map[segment]; };
        size_t e = 0; rides.reserve(region.rides.size() + region.exits.size()); exit_at.reserve(rides.capacity());
        auto add = [&](Ride r, int32_t exit) { r.segment = local(r.segment); r.from = w.local_number[r.from]; if (exit < 0) r.to = w.local_number[r.to]; rides.push_back(r); exit_at.push_back(exit); };
        // Inside one second a trip's rides must keep their order: a local ride may come before or after the crossing ride of its trip. Local first is right
        // unless the local ride is a later segment, which then has another segment number and is not reached from this one.
        for (const Ride &r : region.rides) { while (e < region.exits.size() && w.crossings[region.exits[e]].ride.departure < r.departure) { add(w.crossings[region.exits[e]].ride, region.exits[e]); e++; } add(r, -1); }
        for (; e < region.exits.size(); e++) add(w.crossings[region.exits[e]].ride, region.exits[e]);
        for (int32_t c : region.entries) local(w.crossings[c].next_segment);
        walk_first.push_back(0);
        for (int32_t s : region.stations) { extra.push_back(w.extra(s)); for (int32_t f = w.offsets[s]; f < w.offsets[s + 1]; f++) { walk_to.push_back(w.local_number[w.targets[f]]); walk_seconds.push_back(w.seconds[f]); } walk_first.push_back((int32_t)walk_to.size()); }
        region.rides.release();
    }
};

// Per station three rows of sixteen times: ready to board a train; ready to board anything else (both without the boarding part); arrived for good.
struct LocalSearch {
    const RegionRides &in; const Window &w; const Region &region; const vector<Ride> &rides; const vector<int32_t> &exit_at, &walk_first, &walk_to, &walk_seconds, &extra;
    vector<Lanes> state, rode; vector<Mask> seated;
    LocalSearch(const RegionRides &r) : in(r), w(r.w), region(r.region), rides(r.rides), exit_at(r.exit_at), walk_first(r.walk_first), walk_to(r.walk_to), walk_seconds(r.walk_seconds), extra(r.extra),
        state(3 * r.region.stations.size()), rode(2 * r.region.stations.size()), seated(r.segments) {}
    void clear() { const Lanes never = _mm512_set1_epi32(NEVER); for (auto &x : state) x = never; for (auto &x : rode) x = never; std::fill(seated.begin(), seated.end(), (Mask)0); }
    inline void get_off(int32_t station, int32_t global, int mode, Lanes arrival, Mask who) {
        Lanes *s = &state[3 * station]; const int part = w.off(global, mode), x = mode == 2 ? extra[station] : 0;
        const Lanes ready_other = _mm512_add_epi32(arrival, _mm512_set1_epi32(part + x)), ready_train = _mm512_add_epi32(arrival, _mm512_set1_epi32(part + (x + extra[station])));
        // Only an earlier vehicle makes this one useless, not an earlier walk to the station: two walks in a row are not allowed, so walks may start from here that could not from there.
        Lanes *v = &rode[2 * station]; const Lanes off = _mm512_add_epi32(arrival, _mm512_set1_epi32(part));     // v[0]: earliest vehicle; v[1]: earliest moment ready with all extras
        who &= _mm512_cmplt_epi32_mask(arrival, v[0]) | _mm512_cmplt_epi32_mask(off, v[1]); if (!who) return;
        v[0] = _mm512_mask_min_epi32(v[0], who, v[0], arrival); v[1] = _mm512_mask_min_epi32(v[1], who, v[1], ready_other);
        s[0] = _mm512_mask_min_epi32(s[0], who, s[0], ready_train); s[1] = _mm512_mask_min_epi32(s[1], who, s[1], ready_other); s[2] = _mm512_mask_min_epi32(s[2], who, s[2], arrival);
        for (int32_t f = walk_first[station]; f < walk_first[station + 1]; f++) {
            Lanes *n = &state[3 * walk_to[f]]; const int walk = walk_seconds[f], xn = extra[walk_to[f]];
            n[0] = _mm512_mask_min_epi32(n[0], who, n[0], _mm512_add_epi32(arrival, _mm512_set1_epi32(part + std::max(walk, x + xn))));
            n[1] = _mm512_mask_min_epi32(n[1], who, n[1], _mm512_add_epi32(arrival, _mm512_set1_epi32(part + std::max(walk, x))));
            n[2] = _mm512_mask_min_epi32(n[2], who, n[2], _mm512_add_epi32(arrival, _mm512_set1_epi32(walk)));
        }
    }
    // starts: up to sixteen entries of this region, in the order of arrival. on_exit(crossing ride, mask of the starts that catch it).
    template <class OnExit> void run(const int32_t *starts, int count, int32_t horizon, OnExit on_exit) {
        clear(); alignas(64) int32_t earliest[LANES], limit[LANES]; int32_t first = NEVER, last = 0;
        for (int l = 0; l < LANES; l++) { earliest[l] = NEVER; limit[l] = 0; }
        for (int l = 0; l < count; l++) { const Crossing &c = w.crossings[starts[l]]; earliest[l] = c.ride.arrival; limit[l] = std::min(c.ride.departure + DAY, horizon); first = std::min(first, c.ride.arrival); last = std::max(last, limit[l]); }
        const Lanes limits = _mm512_load_si512(limit);
        size_t at = std::lower_bound(rides.begin(), rides.end(), first, [](const Ride &r, int32_t t) { return r.departure < t; }) - rides.begin(); int entered = 0;
        for (; at < rides.size(); at++) {
            const Ride &r = rides[at]; if (r.departure > last) break;
            while (entered < count && earliest[entered] <= r.departure) {
                const Crossing &c = w.crossings[starts[entered]]; seated[in.map[c.next_segment]] |= (Mask)(1 << entered);
                if (c.ride.alight) get_off(w.local_number[c.ride.to], c.ride.to, c.ride.mode, _mm512_set1_epi32(c.ride.arrival), (Mask)(1 << entered));
                entered++;
            }
            Mask who = seated[r.segment]; const int32_t global = region.stations[r.from];
            const Lanes departure = _mm512_set1_epi32(r.departure);
            if (r.board && who != 0xFFFF) who |= _mm512_cmple_epi32_mask(_mm512_add_epi32(state[3 * r.from + (r.mode == 2 ? 0 : 1)], _mm512_set1_epi32(w.off(global, r.mode))), departure);
            if (!who) continue;
            seated[r.segment] = who; who &= _mm512_cmple_epi32_mask(_mm512_set1_epi32(r.arrival), limits); if (!who) continue;
            if (exit_at[at] >= 0) { on_exit(exit_at[at], who); continue; }
            if (r.alight) get_off(r.to, region.stations[r.to], r.mode, _mm512_set1_epi32(r.arrival), who);
        }
        for (; entered < count; entered++) { const Crossing &c = w.crossings[starts[entered]]; if (c.ride.alight) get_off(w.local_number[c.ride.to], c.ride.to, c.ride.mode, _mm512_set1_epi32(c.ride.arrival), (Mask)(1 << entered)); }
    }
};
