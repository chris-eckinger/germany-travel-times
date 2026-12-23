// Writes the window for check.c: all rides, latest first, each with what the three stages need. Usage: export <dump> <regions.i4> <kind> <ticket> <output> <marks folder>
#include "window.h"
struct Out { int32_t from, to, departure, arrival, seat, seat_behind, region; uint8_t board, alight, mode, shared; };       // seat: the trip's piece; seat_behind: the piece the ride leads into; region: -1 for a crossing ride
int main(int, char **a) {
    const Window w = load_window(a[1], a[2], atoi(a[3]), atoi(a[4])); vector<vector<uint8_t>> chosen; for (int c = 0; c < 3; c++) chosen.push_back(read_file<uint8_t>(string(a[6]) + "/marks-" + w.kinds[c] + (atoi(a[4]) ? "-ticket" : "")));
    vector<Out> all; all.reserve(w.rides_total); auto add = [&](const Ride &r, int32_t behind, int32_t region) { all.push_back({r.from, r.to, r.departure, r.arrival, r.segment, behind, region, r.board, r.alight, r.mode, chosen[r.copy][r.source]}); };
    // Inside one second the pieces of a trip must come in their order: pieces are numbered along the trip.
    for (int region = 0; region < w.region_count; region++) for (const Ride &r : w.regions[region].rides) add(r, r.segment, region); for (const auto &c : w.crossings) add(c.ride, c.next_segment, -1);
    vector<uint32_t> place(all.size()); std::iota(place.begin(), place.end(), 0u);
    std::sort(place.begin(), place.end(), [&](uint32_t x, uint32_t y) { const Out &p = all[x], &q = all[y]; if (p.departure != q.departure) return p.departure > q.departure; if (p.seat != q.seat) return p.seat > q.seat; if ((p.region < 0) != (q.region < 0)) return p.region < 0; return x > y; });
    FILE *f = fopen(a[5], "wb"); const int32_t head[4] = {(int32_t)all.size(), w.segment_count, w.region_count, w.station_count}; fwrite(head, 4, 4, f); vector<Out> sorted(all.size()); for (size_t i = 0; i < all.size(); i++) sorted[i] = all[place[i]]; fwrite(sorted.data(), sizeof(Out), sorted.size(), f); fclose(f); printf("%zu rides\n", all.size());
}
