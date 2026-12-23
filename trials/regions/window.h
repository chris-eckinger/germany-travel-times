// The 48-hour window of one kind of day, cut into regions: local rides per region, crossing rides between them.
// Input: the folders written by dump.mjs, and one region number per station.
#pragma once
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
#include <algorithm>
#include <numeric>
#include <chrono>
#include <initializer_list>
#include <fcntl.h>
#include <sys/mman.h>
#include <unistd.h>
using std::vector; using std::string;
static const int32_t NEVER = 0x3fffffff, DAY = 86400;
static double now() { return std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count(); }
template <class T> static vector<T> read_file(const string &path, bool optional = false) {
    FILE *file = fopen(path.c_str(), "rb"); if (!file) { if (optional) return {}; perror(path.c_str()); exit(1); }
    fseek(file, 0, SEEK_END); size_t bytes = ftell(file); fseek(file, 0, SEEK_SET); vector<T> all(bytes / sizeof(T));
    if (bytes && fread(all.data(), 1, bytes, file) != bytes) { perror(path.c_str()); exit(1); } fclose(file); return all;
}
// The dump exists in two layouts: that of dump.mjs here (stations/offsets.i4, <kind>/hop_ride.bin, <kind>/ticket_flags.bin) and that of prototype/always-on
// (fp_offsets.i4, <kind>/hop_ride.Uint16Array, <kind>-ticket/hop_flags.Uint8Array). The first file found is read.
template <class T> static vector<T> read_either(const string &folder, std::initializer_list<string> names) {
    for (const string &name : names) if (FILE *file = fopen((folder + "/" + name).c_str(), "rb")) { fclose(file); return read_file<T>(folder + "/" + name); }
    fprintf(stderr, "%s: %s is missing\n", folder.c_str(), names.begin()->c_str()); exit(1);
}
template <class T> static vector<T> read_stream(const string &folder, const string &kind, const string &name) { return read_either<T>(folder, {kind + "/" + name + ".bin", kind + "/" + name + (sizeof(T) == 4 ? ".Int32Array" : sizeof(T) == 2 ? ".Uint16Array" : ".Uint8Array")}); }
static vector<uint8_t> read_flags(const string &folder, const string &kind, bool ticket) { return ticket ? read_either<uint8_t>(folder, {kind + "/ticket_flags.bin", kind + "-ticket/hop_flags.Uint8Array"}) : read_stream<uint8_t>(folder, kind, "hop_flags"); }

// A ride of the window. segment: the piece of its trip between two crossing rides (a crossing ride leads from its segment to the next one).
struct Ride { int32_t from, to, departure, arrival, segment, source; uint8_t board, alight, mode, copy; };      // source: the ride's number in its kind of day
struct Crossing { Ride ride; int32_t next_segment, from_region, to_region, number; int32_t next_departure; };   // next_departure: the trip's next ride leaves the arrival station then, if one may board it (else -1)
// The rides inside regions lie in a file without a name beside the region file; the system may drop them from memory at any time and read them again.
struct RideList {
    Ride *first = nullptr; size_t count = 0;
    Ride *begin() const { return first; } Ride *end() const { return first + count; } size_t size() const { return count; } const Ride &operator[](size_t i) const { return first[i]; }
    void release() const { const size_t page = 4096, a = ((size_t)first + page - 1) / page * page, b = (size_t)end() / page * page; if (b > a) madvise((void *)a, b - a, MADV_DONTNEED); }       // not needed for the moment
};
struct Region { vector<int32_t> stations; RideList rides; vector<int32_t> exits, entries; };                // exits, entries: crossing rides by number, in the order of departure / arrival
struct Window {
    int32_t station_count = 0, segment_count = 0, region_count = 0; vector<int32_t> region_of, offsets, targets, seconds, change_rows; vector<uint8_t> change_row;
    vector<Region> regions; vector<Crossing> crossings; vector<int32_t> local_number;                           // local_number: station -> its place in its region
    string kinds[3]; size_t rides_total = 0;
    int off(int32_t s, int mode) const { return change_rows[4 * change_row[s] + mode]; }
    int extra(int32_t s) const { return change_rows[4 * change_row[s] + 3]; }
};
static const char *KIND_NAMES[4] = {"weekday", "friday", "saturday", "sunday"};
static const int DAYS_AROUND[4][3] = {{0, 0, 0}, {0, 1, 2}, {1, 2, 3}, {2, 3, 0}};

static Window load_window(const string &folder, const string &region_file, int kind, bool ticket) {
    Window w; w.offsets = read_either<int32_t>(folder, {"stations/offsets.i4", "fp_offsets.i4"}); w.targets = read_either<int32_t>(folder, {"stations/targets.i4", "fp_targets.i4"}); w.seconds = read_either<int32_t>(folder, {"stations/seconds.i4", "fp_seconds.i4"});
    w.change_row = read_either<uint8_t>(folder, {"stations/change_row.u1", "change_row.u1"}); w.change_rows = read_either<int32_t>(folder, {"stations/change_rows.i4", "change_rows.i4"});
    w.station_count = (int32_t)w.offsets.size() - 1; w.region_of = read_file<int32_t>(region_file);
    if ((int32_t)w.region_of.size() != w.station_count) { fprintf(stderr, "the regions do not fit the stations\n"); exit(1); }
    w.region_count = 1 + *std::max_element(w.region_of.begin(), w.region_of.end()); w.regions.resize(w.region_count); w.local_number.resize(w.station_count);
    for (int32_t s = 0; s < w.station_count; s++) { auto &list = w.regions[w.region_of[s]].stations; w.local_number[s] = (int32_t)list.size(); list.push_back(s); }
    // Twice over the three days: first the rides per region are counted, then each goes to its place in the file.
    vector<size_t> counts(w.region_count + 1, 0), next; Ride *all = nullptr; size_t bytes = 0;
    for (int round = 0; round < 2; round++) {
    if (round) {
        next.assign(w.region_count + 1, 0); for (int r = 0; r < w.region_count; r++) next[r + 1] = next[r] + counts[r]; bytes = std::max<size_t>(1, next[w.region_count]) * sizeof(Ride);
        string name = region_file + ".rides-XXXXXX"; const int file = mkstemp(name.data()); if (file < 0 || ftruncate(file, bytes)) { perror(name.c_str()); exit(1); } unlink(name.c_str());
        all = (Ride *)mmap(nullptr, bytes, PROT_READ | PROT_WRITE, MAP_SHARED, file, 0); if (all == MAP_FAILED) { perror("rides on disk"); exit(1); } close(file);
        for (int r = 0; r < w.region_count; r++) w.regions[r].rides = {all + next[r], counts[r]};
        w.segment_count = 0; w.rides_total = 0;
    }
    for (int copy = 0; copy < 3; copy++) {
        const string day = KIND_NAMES[DAYS_AROUND[kind][copy]]; w.kinds[copy] = day;
        const int32_t shift = (copy - 1) * DAY, from_clock = copy == 0 ? DAY : 0, to_clock = copy == 0 ? 3 * DAY : copy == 1 ? 2 * DAY : DAY;       // a vehicle that set out yesterday may still run after tomorrow 0:00 (clock 48:00 and later)
        const auto first = read_stream<int32_t>(folder, day, "trip_first_station"), start = read_stream<int32_t>(folder, day, "trip_start_time"); const auto hops = read_stream<uint16_t>(folder, day, "trip_hops"); const auto mode = read_stream<uint8_t>(folder, day, "trip_mode");
        const auto to = read_stream<int32_t>(folder, day, "hop_arrival_station"); const auto ride = read_stream<uint16_t>(folder, day, "hop_ride"), dwell = read_stream<uint16_t>(folder, day, "hop_dwell"); const auto flags = read_flags(folder, day, ticket);
        const auto mh = read_stream<int32_t>(folder, day, "mismatch_hop"), ms = read_stream<int32_t>(folder, day, "mismatch_station"), lrh = read_stream<int32_t>(folder, day, "long_ride_hop"), lrs = read_stream<int32_t>(folder, day, "long_ride_seconds"), ldh = read_stream<int32_t>(folder, day, "long_dwell_hop"), lds = read_stream<int32_t>(folder, day, "long_dwell_seconds");
        size_t hop = 0, m = 0, lr = 0, ld = 0; vector<Ride> trip;
        for (size_t t = 0; t < hops.size(); t++) {
            int32_t clock = start[t], from = first[t]; trip.clear();
            for (int step = 0; step < hops[t]; step++, hop++) {
                int32_t r = ride[hop], d = dwell[hop];
                if (r == 65535 && lr < lrh.size() && lrh[lr] == (int32_t)hop) r = lrs[lr++];
                if (d == 65535 && ld < ldh.size() && ldh[ld] == (int32_t)hop) d = lds[ld++];
                if (step) clock += d;
                if (m < mh.size() && mh[m] == (int32_t)hop) from = ms[m++];
                if (clock >= from_clock && clock < to_clock) trip.push_back({from, to[hop], clock + shift, clock + r + shift, 0, (int32_t)hop, (uint8_t)(flags[hop] & 1), (uint8_t)(flags[hop] >> 1 & 1), mode[t], (uint8_t)copy});
                clock += r; from = to[hop];
            }
            // rides before the first boarding and behind the last alighting serve nobody
            size_t a = 0, b = trip.size(); while (a < b && !trip[a].board) a++; while (b > a && !trip[b - 1].alight) b--;
            if (a == b) continue;
            int32_t segment = w.segment_count++; w.rides_total += b - a;
            for (size_t i = a; i < b; i++) {
                Ride &r = trip[i]; r.segment = segment; const int x = w.region_of[r.from], y = w.region_of[r.to];
                if (x == y) { if (round) all[next[x]++] = r; else counts[x]++; }
                else { segment = w.segment_count++; if (round) w.crossings.push_back({r, segment, x, y, 0, i + 1 < b && trip[i + 1].board ? trip[i + 1].departure : -1}); }
            }
        }
        if (round) madvise(all, bytes, MADV_DONTNEED);
    }
    }
    // In the order of departure; inside one second the order of the trip stays (stable), as a ride may take no time.
    #pragma omp parallel for schedule(dynamic)
    for (int r = 0; r < w.region_count; r++) { std::stable_sort(w.regions[r].rides.begin(), w.regions[r].rides.end(), [](const Ride &a, const Ride &b) { return a.departure < b.departure; }); w.regions[r].rides.release(); }
    std::stable_sort(w.crossings.begin(), w.crossings.end(), [](const Crossing &a, const Crossing &b) { return a.ride.departure < b.ride.departure; });
    for (size_t i = 0; i < w.crossings.size(); i++) { Crossing &c = w.crossings[i]; c.number = (int32_t)i; w.regions[c.from_region].exits.push_back((int32_t)i); w.regions[c.to_region].entries.push_back((int32_t)i); }
    for (auto &region : w.regions) std::stable_sort(region.entries.begin(), region.entries.end(), [&](int32_t a, int32_t b) { return w.crossings[a].ride.arrival < w.crossings[b].ride.arrival; });
    for (int32_t s = 0; s < w.station_count; s++) for (int32_t f = w.offsets[s]; f < w.offsets[s + 1]; f++) if (w.region_of[s] != w.region_of[w.targets[f]]) { fprintf(stderr, "a walk between two stations crosses a cut; the method needs cuts without such walks\n"); exit(1); }
    return w;
}
