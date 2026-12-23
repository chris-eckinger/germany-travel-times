// How many rides of a region does anybody need who comes from outside (or goes there)? Counts them for the regions named, for a day whose neighbours are of the same kind.
// Usage: from_outside <dump> <regions.i4> <kind> <ticket> - <region> [<region> ...]    An estimate for a decision, not part of the table: "to a place" is the same search turned round.
#include "local.h"
struct Label { int32_t time, cost, ride; };      // cost: rides not marked yet, only to choose between equal times
// For "to a place" everything is turned round: time runs backwards, rides go from their end to their start, what leaves the region enters it. The change rule is the same both ways.
struct Entry { int32_t arrival, limit, seat, station, global; int mode; bool alight; };
static const int32_t TURN = 6 * DAY;
int main(int count, char **a) {
    setvbuf(stdout, 0, _IOLBF, 0); const Window w = load_window(a[1], a[2], atoi(a[3]), atoi(a[4])); size_t all_rides = 0, all_marked = 0, all_sat = 0;
    const string day = w.kinds[1]; const bool one = w.kinds[0] == w.kinds[1]; if (!one) return 1; vector<uint8_t> marks(read_stream<uint8_t>(a[1], day, "hop_flags").size(), 0), present(marks.size(), 0); const double t = now();
    for (int q = 6; q < count; q++) { const int number = atoi(a[q]); vector<uint8_t> both; for (int turned = 0; turned < 2; turned++) {
        std::fill(marks.begin(), marks.end(), 0); std::fill(present.begin(), present.end(), 0); RegionRides s(w, number); const auto &region = w.regions[number]; vector<Entry> entries;
        if (!turned) for (int32_t e : region.entries) { const Crossing &c = w.crossings[e]; if (c.ride.arrival < 2 * DAY) entries.push_back({c.ride.arrival, std::min(c.ride.departure + DAY, 3 * DAY), s.map[c.next_segment], w.local_number[c.ride.to], c.ride.to, c.ride.mode, (bool)c.ride.alight}); }
        else { vector<Ride> back; vector<int32_t> out; for (size_t x = s.rides.size(); x--;) { Ride r = s.rides[x]; if (s.exit_at[x] >= 0) { const int32_t at = TURN - r.departure; if (r.departure >= DAY && r.departure < 3 * DAY) entries.push_back({at, at + DAY, r.segment, r.from, region.stations[r.from], r.mode, (bool)r.board}); continue; }
                std::swap(r.from, r.to); std::swap(r.board, r.alight); const int32_t d = TURN - r.arrival; r.arrival = TURN - r.departure; r.departure = d; back.push_back(r); out.push_back(-1); }
            vector<size_t> by(back.size()); std::iota(by.begin(), by.end(), 0); std::stable_sort(by.begin(), by.end(), [&](size_t x, size_t y) { return back[x].departure < back[y].departure; }); s.rides.clear(); for (size_t x : by) s.rides.push_back(back[x]); s.exit_at = out; }
 const double x0 = now(); const size_t stations = region.stations.size();
        #pragma omp parallel
        {
            vector<Label> state(3 * stations); vector<int32_t> boarded(s.segments), cost(s.segments), stamp(s.rides.size(), -1); vector<uint8_t> seated(s.segments);
            #pragma omp for schedule(dynamic, 4)
            for (size_t e = 0; e < entries.size(); e++) {
                const Entry &c = entries[e]; const int32_t limit = c.limit; std::fill(state.begin(), state.end(), Label{NEVER, 0, -1}); std::fill(seated.begin(), seated.end(), 0);
                auto put = [&](int32_t where, int32_t time, int32_t k, int32_t ride) { Label &l = state[where]; if (time < l.time || (time == l.time && k < l.cost)) l = {time, k, ride}; };
                auto off = [&](const Ride &r, int32_t station, int32_t global, int32_t k, int32_t ride) { const int part = w.off(global, r.mode), x = r.mode == 2 ? s.extra[station] : 0;
                    Label *l = &state[3 * station]; if (r.arrival + part + x > l[1].time && r.arrival > l[2].time && r.arrival + part + x + s.extra[station] > l[0].time && s.walk_first[station] == s.walk_first[station + 1]) return;
                    put(3 * station, r.arrival + part + x + s.extra[station], k, ride); put(3 * station + 1, r.arrival + part + x, k, ride); put(3 * station + 2, r.arrival, k, ride);
                    for (int32_t f = s.walk_first[station]; f < s.walk_first[station + 1]; f++) { const int walk = s.walk_seconds[f], to = s.walk_to[f]; put(3 * to, r.arrival + part + std::max(walk, x + s.extra[to]), k, ride); put(3 * to + 1, r.arrival + part + std::max(walk, x), k, ride); put(3 * to + 2, r.arrival + walk, k, ride); } };
                const int32_t start = c.seat; seated[start] = 1; boarded[start] = -1; cost[start] = 0; Ride first{}; first.arrival = c.arrival; first.mode = c.mode; if (c.alight) off(first, c.station, c.global, 0, -1);
                for (size_t at = std::lower_bound(s.rides.begin(), s.rides.end(), c.arrival, [](const Ride &r, int32_t v) { return r.departure < v; }) - s.rides.begin(); at < s.rides.size(); at++) {
                    const Ride &r = s.rides[at]; if (r.departure > limit) break; const bool is_new = !marks[r.source];
                    if (r.board) { const Label &l = state[3 * r.from + (r.mode == 2 ? 0 : 1)]; if (l.time < NEVER && l.time + w.off(region.stations[r.from], r.mode) <= r.departure && (!seated[r.segment] || l.cost + is_new < cost[r.segment])) { seated[r.segment] = 1; boarded[r.segment] = (int32_t)at; cost[r.segment] = l.cost + is_new; stamp[at] = l.ride; } }
                    if (!seated[r.segment] || r.arrival > limit || s.exit_at[at] >= 0 || !r.alight) continue;
                    // which ride one boarded with has to stay with the ride one gets off, since a later boarding may take its place
                    off(r, r.to, region.stations[r.to], cost[r.segment] + (is_new && boarded[r.segment] != (int32_t)at), (int32_t)at);
                }
                // Back from every station. A later boarding of the same trip is as good for all that follows, and what came before it used the earlier one: both are marked.
                static thread_local vector<int32_t> todo, done; static thread_local vector<uint8_t> seen; seen.assign(s.rides.size(), 0); todo.clear();
                for (size_t x = 0; x < stations; x++) for (int row = 0; row < 3; row++) if (state[3 * x + row].time < NEVER && state[3 * x + row].ride >= 0 && !seen[state[3 * x + row].ride]) { seen[state[3 * x + row].ride] = 1; todo.push_back(state[3 * x + row].ride); }
                while (!todo.empty()) { const int32_t x = todo.back(); todo.pop_back(); marks[s.rides[x].source] = 1; const int32_t b = boarded[s.rides[x].segment]; if (b < 0) continue; marks[s.rides[b].source] = 1; const int32_t before = stamp[b]; if (before >= 0 && !seen[before]) { seen[before] = 1; todo.push_back(before); } }
            }
        }
        size_t rides = 0, marked = 0; for (size_t x = 0; x < s.rides.size(); x++) { const Ride &r = s.rides[x]; if (s.exit_at[x] >= 0 || present[r.source]) continue; present[r.source] = 1; rides++; marked += marks[r.source]; }
        printf("region %2d %s: %6zu stations %6zu entries %8zu rides a day, needed %8zu = %.1f%%  %.1f s\n", number, turned ? "to  " : "from", stations, entries.size(), rides, marked, 100. * marked / std::max<size_t>(1, rides), now() - x0);
        if (!turned) both = marks; else { size_t any = 0; for (size_t x = 0; x < marks.size(); x++) any += present[x] && (marks[x] || both[x]); printf("region %2d both directions together %.1f%%\n", number, 100. * any / std::max<size_t>(1, rides)); }
    } }
}
