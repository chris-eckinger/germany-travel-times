// What the programs need to keep results of regions between runs (KEEP_REGIONS).
#pragma once
#include "graph.h"
#include <dirent.h>
#include <set>
#include <unordered_map>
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
static void remove_others(const string &folder, const string &mark, const std::set<string> &in_use) {
    DIR *d = opendir(folder.c_str()); if (!d) return; vector<string> old; while (const dirent *e = readdir(d)) if (!strncmp(e->d_name, mark.c_str(), mark.size()) && !in_use.count(e->d_name)) old.push_back(e->d_name);
    closedir(d); for (const string &x : old) unlink((folder + "/" + x).c_str());
}
