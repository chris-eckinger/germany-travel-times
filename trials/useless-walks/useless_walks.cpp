// Which walks from a tile to a station can never be of use? Search engines call this pruning an index with a guarantee.
//
//   useless_walks <input folder> <file to write> <kind of day> [<kind of day> ...]
//
// The input folder comes from export_network.mjs and walk_lists.py beside this file, or, for one kind of ticket and one choice of countries, from
// trials/search/export_inputs.mjs (branch claude/research-search). Written: one byte per walk, 1 = keep.
//
// The rule. A walk to station B is useless when every trip one can board there can be boarded at another station of the same tile without
// leaving the door earlier, and the same holds the other way round for every trip that sets down at B, on every kind of day given.
//   The other station lies before B on the trip: whoever boards there passes B anyway.
//   It lies behind B: then every stop between them must be reachable from the tile on foot no later than by the trip.
// B's footpaths count like further walks from the tile, because the engine allows a footpath right after the walk from the door. What is
// reached that way may be made up for by another station and its footpath (not with ONLY_DIRECT=1 in the environment).
// The longest walks of a tile are looked at first; what is dropped is not used as an argument for dropping others.
// The nearest station of a list always stays: the page names the tile after it.
// Must be worked out again whenever trips, footpaths or walks change. The same trip in another file is not recognised (then more is kept).
//
// Optional streams, for a site with several countries that can be switched off:
//   hop_flags_ticket, hop_flags_ticket_abroad in a day: who may get on and off with the ticket. The rule has to hold for each of them.
//   access_source in tiles.bin: 0 = the country's own list, else the link or set that adds the walk. An own walk may only be replaced by own walks,
//     another one by own walks and those of the same source, so nothing depends on a country being switched on.
//   station_shared in tiles.bin: 1 = two stations of one country are one here, because a third country's file has only one. Switched off, they are two
//     again: walks to it always stay and make up for nothing.
//   home in tiles.bin and footpath_home in footpaths.bin: only footpaths of the tile's own country make up for anything.
#include <algorithm>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fcntl.h>
#include <string>
#include <sys/mman.h>
#include <sys/stat.h>
#include <vector>

struct Container {
    const uint8_t *bytes;
    explicit Container(const std::string &path) {
        const int file = open(path.c_str(), O_RDONLY); struct stat about;
        if (file < 0 || fstat(file, &about)) { perror(path.c_str()); exit(1); }
        bytes = (const uint8_t *)mmap(nullptr, about.st_size, PROT_READ, MAP_PRIVATE, file, 0);
        if (bytes == MAP_FAILED) { perror(path.c_str()); exit(1); }
    }
    template <class T> const T *stream(const char *name, uint32_t *count = nullptr, bool optional = false) const {
        const uint32_t streams = *(const uint32_t *)(bytes + 12);
        for (uint32_t index = 0; index < streams; index++) {
            const uint8_t *entry = bytes + 64 + 40 * (size_t)index;
            if (strncmp((const char *)entry, name, 24)) continue;
            if (count) *count = *(const uint32_t *)(entry + 28);
            return (const T *)(bytes + *(const uint32_t *)(entry + 32));
        }
        if (optional) return nullptr;
        fprintf(stderr, "no stream %s\n", name); exit(1);
    }
};

struct Day {                                    // rides in the order of the trips
    std::vector<const uint8_t *> variants;
    uint32_t rides, trips;
    std::vector<int32_t> from, leaves, arrives; const int32_t *to; std::vector<uint8_t> flags;   // flags: 1 may board, 2 may get off
    std::vector<uint8_t> first, last;           // of its trip
    std::vector<uint32_t> boarding_start, boarding, alighting_start, alighting;           // per station
    Day(const Container &file, int stations) {
        const int32_t *start = file.stream<int32_t>("trip_first_station", &trips), *time = file.stream<int32_t>("trip_start_time");
        const uint16_t *length = file.stream<uint16_t>("trip_hops"), *ride = file.stream<uint16_t>("hop_ride"), *dwell = file.stream<uint16_t>("hop_dwell");
        to = file.stream<int32_t>("hop_arrival_station", &rides); const uint8_t *own = file.stream<uint8_t>("hop_flags"); flags.assign(own, own + rides); variants.push_back(own);
        for (const char *name : { "hop_flags_ticket", "hop_flags_ticket_abroad" }) if (const uint8_t *more = file.stream<uint8_t>(name, nullptr, true)) { variants.push_back(more); for (uint32_t ride = 0; ride < rides; ride++) flags[ride] |= more[ride]; }
        uint32_t moves, long_rides, long_dwells, move = 0, long_ride = 0, long_dwell = 0;
        const int32_t *move_ride = file.stream<int32_t>("mismatch_hop", &moves), *move_station = file.stream<int32_t>("mismatch_station");
        const int32_t *long_ride_at = file.stream<int32_t>("long_ride_hop", &long_rides), *long_ride_seconds = file.stream<int32_t>("long_ride_seconds");
        const int32_t *long_dwell_at = file.stream<int32_t>("long_dwell_hop", &long_dwells), *long_dwell_seconds = file.stream<int32_t>("long_dwell_seconds");
        from.resize(rides); leaves.resize(rides); arrives.resize(rides); first.assign(rides, 0); last.assign(rides, 0);
        uint32_t at = 0;
        for (uint32_t trip = 0; trip < trips; trip++) {
            int32_t station = start[trip], clock = time[trip];
            for (int step = 0; step < length[trip]; step++, at++) {
                int32_t rides_for = ride[at], waits = dwell[at];                          // the wait comes before the ride
                if (long_ride < long_rides && long_ride_at[long_ride] == (int32_t)at) rides_for = long_ride_seconds[long_ride++];
                if (long_dwell < long_dwells && long_dwell_at[long_dwell] == (int32_t)at) waits = long_dwell_seconds[long_dwell++];
                if (move < moves && move_ride[move] == (int32_t)at) station = move_station[move++];
                if (step) clock += waits;
                from[at] = station; leaves[at] = clock; clock += rides_for; arrives[at] = clock; station = to[at];
                first[at] = step == 0; last[at] = step + 1 == length[trip];
            }
        }
        if (at != rides) { fprintf(stderr, "trips and rides do not belong together\n"); exit(1); }
        boarding_start.assign(stations + 1, 0); alighting_start.assign(stations + 1, 0);
        for (at = 0; at < rides; at++) { if (flags[at] & 1) boarding_start[from[at] + 1]++; if (flags[at] & 2) alighting_start[to[at] + 1]++; }
        for (int station = 0; station < stations; station++) { boarding_start[station + 1] += boarding_start[station]; alighting_start[station + 1] += alighting_start[station]; }
        boarding.resize(boarding_start[stations]); alighting.resize(alighting_start[stations]);
        std::vector<uint32_t> next = boarding_start, after = alighting_start;
        for (at = 0; at < rides; at++) { if (flags[at] & 1) boarding[next[from[at]]++] = at; if (flags[at] & 2) alighting[after[to[at]]++] = at; }
    }
};

// Can every trip that is boarded at the station after a walk of so many seconds be had from the walks that are left?
static bool boardings_covered(const Day &day, const uint8_t *flags, const std::vector<int32_t> &walk, const std::vector<int32_t> &there, int station, int seconds) {
    if (there[station] <= seconds) return true;
    for (uint32_t index = day.boarding_start[station]; index < day.boarding_start[station + 1]; index++) {
        const uint32_t ride = day.boarding[index]; if (!(flags[ride] & 1)) continue; const int32_t time = day.leaves[ride], door = time - seconds; bool covered = false;
        for (uint32_t at = ride; !covered && !day.first[at];) {                             // stations before
            at--; if (day.leaves[at] < door) break;
            covered = (flags[at] & 1) && day.leaves[at] - there[day.from[at]] >= door;
        }
        for (uint32_t at = ride; !covered; at++) {                                          // stations behind
            if ((flags[at] & 2) && walk[day.to[at]] > day.arrives[at] - door) break;
            covered = day.last[at] || ((flags[at + 1] & 1) && day.leaves[at + 1] - there[day.from[at + 1]] >= door);
        }
        if (!covered) return false;
    }
    return true;
}
// The mirror image: trips that set down at the station, followed by the walk to the tile.
static bool alightings_covered(const Day &day, const uint8_t *flags, const std::vector<int32_t> &walk, const std::vector<int32_t> &there, int station, int seconds) {
    if (there[station] <= seconds) return true;
    for (uint32_t index = day.alighting_start[station]; index < day.alighting_start[station + 1]; index++) {
        const uint32_t ride = day.alighting[index]; if (!(flags[ride] & 2)) continue; const int32_t time = day.arrives[ride], door = time + seconds; bool covered = false;
        for (uint32_t at = ride; !covered && !day.last[at];) {
            at++; if (day.arrives[at] > door) break;
            covered = (flags[at] & 2) && day.arrives[at] + there[day.to[at]] <= door;
        }
        for (uint32_t at = ride; !covered; at--) {
            if ((flags[at] & 1) && walk[day.from[at]] > door - day.leaves[at]) break;
            covered = day.first[at] || ((flags[at - 1] & 2) && day.arrives[at - 1] + there[day.to[at - 1]] <= door);
        }
        if (!covered) return false;
    }
    return true;
}

int main(int count, char **arguments) {
    if (count < 4) { fprintf(stderr, "useless_walks <input folder> <file to write> <kind of day> ...\n"); return 1; }
    const std::string folder = arguments[1]; const Container tiles(folder + "/tiles.bin"), paths(folder + "/footpaths.bin");
    uint32_t tile_total, station_total;
    const int32_t *offsets = tiles.stream<int32_t>("access_offsets", &tile_total), *stations = tiles.stream<int32_t>("access_stations"); const uint16_t *seconds = tiles.stream<uint16_t>("access_seconds");
    const int32_t *path_offsets = paths.stream<int32_t>("footpath_offsets", &station_total), *path_to = paths.stream<int32_t>("footpath_targets"); const uint16_t *path_seconds = paths.stream<uint16_t>("footpath_seconds");
    tile_total--; station_total--;
    std::vector<Day> days; for (int index = 3; index < count; index++) days.emplace_back(Container(folder + "/" + arguments[index] + ".bin"), station_total);
    std::vector<uint8_t> keep(offsets[tile_total], 1); const int32_t NEVER = 1 << 29;
    const uint8_t *source = tiles.stream<uint8_t>("access_source", nullptr, true); const bool only_direct = getenv("ONLY_DIRECT");
    const uint8_t *home = tiles.stream<uint8_t>("home", nullptr, true), *path_home = paths.stream<uint8_t>("footpath_home", nullptr, true);
    const uint8_t *shared = tiles.stream<uint8_t>("station_shared", nullptr, true);
    #pragma omp parallel
    {
        // walk: seconds from the tile straight to a station; there: also by way of a station and a footpath.
        std::vector<int32_t> walk(station_total, NEVER), there(station_total, NEVER); std::vector<int> order;
        #pragma omp for schedule(dynamic, 256)
        for (int64_t tile = 0; tile < (int64_t)tile_total; tile++) {
            const int start = offsets[tile], end = offsets[tile + 1];
            order.clear(); for (int entry = start; entry < end; entry++) order.push_back(entry);
            std::stable_sort(order.begin(), order.end(), [&](int one, int other) { return seconds[one] > seconds[other]; });
            for (const int entry : order) {
                if (shared && shared[stations[entry]]) continue;
                if (entry == start || (source && source[entry] != source[entry - 1])) continue;            // the nearest of its list
                const auto each = [&](auto use) { for (int other = start; other < end; other++) if (other != entry && keep[other] && !(shared && shared[stations[other]]) && (!source || !source[other] || source[other] == source[entry])) use(stations[other], seconds[other]); };
                each([&](int station, int seconds_there) {
                    walk[station] = std::min(walk[station], seconds_there); there[station] = std::min(there[station], seconds_there);
                    if (!only_direct) for (int path = path_offsets[station]; path < path_offsets[station + 1]; path++) if ((!path_home || path_home[path] == home[tile]) && !(shared && shared[path_to[path]])) there[path_to[path]] = std::min(there[path_to[path]], seconds_there + path_seconds[path]);
                });
                const int station = stations[entry], walks = seconds[entry]; bool useless = true;
                for (size_t number = 0; useless && number < days.size(); number++) for (const uint8_t *flags : days[number].variants) {
                    const Day &day = days[number];
                    useless = boardings_covered(day, flags, walk, walk, station, walks) && alightings_covered(day, flags, walk, walk, station, walks);
                    for (int path = path_offsets[station]; useless && path < path_offsets[station + 1]; path++)
                        useless = boardings_covered(day, flags, walk, there, path_to[path], walks + path_seconds[path]) && alightings_covered(day, flags, walk, there, path_to[path], walks + path_seconds[path]);
                    if (!useless) break;
                }
                if (useless) keep[entry] = 0;
                each([&](int station, int) { walk[station] = there[station] = NEVER; for (int path = path_offsets[station]; path < path_offsets[station + 1]; path++) there[path_to[path]] = NEVER; });
            }
        }
    }
    int64_t kept = 0; for (const uint8_t one : keep) kept += one;
    FILE *file = fopen(arguments[2], "wb"); if (!file || fwrite(keep.data(), 1, keep.size(), file) != keep.size() || fclose(file)) { perror(arguments[2]); return 1; }
    printf("%u tiles, %zu walks, %lld kept (%.1f%%)\n", tile_total, keep.size(), (long long)kept, 100.0 * kept / keep.size());
}
