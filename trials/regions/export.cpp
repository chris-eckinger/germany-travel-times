// Writes the window for check.c: all rides, latest first, each with what the three stages need. Usage: export <dump> <regions.i4> <kind> <ticket> <output> <marks folder>
#include "window.h"
struct Out { int32_t from, to, departure, arrival, seat, seat_behind, region; uint8_t board, alight, mode, shared; };       // seat: the trip's piece; seat_behind: the piece the ride leads into; region: -1 for a crossing ride
int main(int, char **a) {
    const Window w = load_window(a[1], a[2], atoi(a[3]), atoi(a[4])); vector<vector<uint8_t>> chosen; for (int c = 0; c < 3; c++) chosen.push_back(read_file<uint8_t>(string(a[6]) + "/marks-" + w.kinds[c] + (atoi(a[4]) ? "-ticket" : "")));
    // Second by second from the last departure to the first; inside one second the pieces of a trip must come in their order: pieces are numbered along the trip.
    const auto out = [&](const Ride &r, int32_t behind, int32_t region) { return Out{r.from, r.to, r.departure, r.arrival, r.segment, behind, region, r.board, r.alight, r.mode, chosen[r.copy][r.source]}; };
    const int K = w.region_count; vector<size_t> left(K + 1); for (int k = 0; k < K; k++) left[k] = w.regions[k].rides.size(); left[K] = w.crossings.size();
    FILE *f = fopen(a[5], "wb"); if (!f) { perror(a[5]); return 1; } const int32_t head[4] = {(int32_t)w.rides_total, w.segment_count, w.region_count, w.station_count}; fwrite(head, 4, 4, f); vector<Out> second; size_t written = 0;
    for (int32_t time = 2 * DAY; time >= -DAY; time--) {
        second.clear();
        for (int k = 0; k < K; k++) { const auto &rides = w.regions[k].rides; while (left[k] && rides[left[k] - 1].departure == time) { const Ride &r = rides[--left[k]]; second.push_back(out(r, r.segment, k)); } }
        while (left[K] && w.crossings[left[K] - 1].ride.departure == time) { const Crossing &c = w.crossings[--left[K]]; second.push_back(out(c.ride, c.next_segment, -1)); }
        std::stable_sort(second.begin(), second.end(), [](const Out &p, const Out &q) { return p.seat != q.seat ? p.seat > q.seat : (p.region < 0) > (q.region < 0); }); written += second.size();
        if (fwrite(second.data(), sizeof(Out), second.size(), f) != second.size()) { perror(a[5]); return 1; }
    }
    if (fclose(f) || written != w.rides_total) { fprintf(stderr, "the export is incomplete\n"); return 1; } printf("%zu rides\n", written);
}
