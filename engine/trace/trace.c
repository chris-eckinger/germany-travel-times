// Which trip is behind a time on the map? A program of its own beside the page's engine: it searches a region as the page does (engine.c with seeds.patch,
// and packed.h, which reads the region files) and then follows single trips through the answer. Nothing is stored during the search; a trip is found again
// from the arrival it must reach. All times are those of the scan: from the place everything runs backwards and has the opposite sign.
#include "engine_with_seeds.c"
static void forget_places(void) {}
#include "packed.h"

static int32_t *onward[TABLE_LIMIT]; static int32_t *near_walk;                    // onward: the next hop of the same trip, or -1; near_walk: seconds on foot from where one stands, or -1
static int32_t kept_seed_count; static const int32_t *kept_seed_stations, *kept_seed_leave, *kept_seed_arrival;
// The latest moment at which one can be ready here and still arrive by "arrival"; "time" when the list has none. Whoever changes here for the same arrival then goes on with the same vehicles,
// however early they came, and nobody waits any longer in all.
static int32_t latest_ready(const StationState *state, int32_t time, int32_t arrival) {
    const int32_t count = (int32_t)state->count; const Pair *pairs = count > 2 ? pairs_of(state) : 0;
    for (int32_t index = 0; index < count; index++) {
        const Pair *pair = index == count - 1 ? &state->newest : index == count - 2 ? &state->second : &pairs[index];
        if (pair->leave < time) break;
        if (arrival_of(pair->arrive) == arrival) return pair->leave;
    }
    return time;
}
typedef struct { int32_t board_station, alight_station, board_time, alight_time, may_board, may_alight, trip; } Ride;

static Ride ride_at(const DayCopy *copy, int32_t position) {
    const uint32_t *hop = copy->hops + 3 * (size_t)position; const int32_t departure = (int32_t)(hop[2] & EIGHTEEN_BITS) + copy->shift;
    int32_t ride = (int32_t)((hop[0] >> 20) | ((hop[2] >> 31) << 12)); if (ride == LONG_RIDE_MARK) ride = long_ride_of(copy->table, position);
    const int32_t from = (int32_t)(hop[0] & TWENTY_BITS), to = (int32_t)(hop[1] & TWENTY_BITS), board = (int32_t)((hop[1] >> 20) & 1), alight = (int32_t)((hop[1] >> 21) & 1), trip = (int32_t)((hop[1] >> 22) | (((hop[2] >> 18) & 0x1FFF) << 10));
    if (scan_direction == DIRECTION_TO_PLACE) return (Ride){ from, to, departure, departure + ride, board, alight, trip };
    return (Ride){ to, from, -departure - ride, -departure, alight, board, trip };
}
// After a scan: prepares for follow. The seeds are the values that were put in at crossings (set_seeds). Returns 0, or -1 when memory ran out.
EXPORT(begin_trace) int32_t begin_trace(int32_t seeds, const int32_t *stations, const int32_t *leave, const int32_t *arrival) {
    kept_seed_count = seeds; kept_seed_stations = stations; kept_seed_leave = leave; kept_seed_arrival = arrival;
    near_walk = allocate(4 * (size_t)station_count); if (!near_walk) return -1;
    for (int32_t station = 0; station < station_count; station++) near_walk[station] = -1;
    for (int32_t number = 0; number < table_count; number++) {
        const Table *table = &tables[number]; const int32_t count = table->hop_count, trips = table->trip_count;
        int32_t *next = onward[number] = allocate(4 * (size_t)count + 4), *last = allocate(4 * (size_t)trips + 4); if (!next || !last) return -1;
        for (int32_t trip = 0; trip < trips; trip++) last[trip] = -1;
        const int32_t forwards = scan_direction == DIRECTION_TO_PLACE;             // the hops stand latest first, so the later ones of a trip come first
        for (int32_t index = 0; index < count; index++) {
            const int32_t position = forwards ? index : count - 1 - index; const uint32_t *hop = table->hops + 3 * (size_t)position; const int32_t trip = (int32_t)((hop[1] >> 22) | (((hop[2] >> 18) & 0x1FFF) << 10));
            next[position] = last[trip]; last[trip] = position;
        }
    }
    return 0;
}
static int32_t is_seeded(int32_t station, int32_t time, int32_t arrival) {
    for (int32_t seed = 0; seed < kept_seed_count; seed++) if (kept_seed_stations[seed] == station && kept_seed_arrival[seed] == arrival && kept_seed_leave[seed] >= time) return 1;
    return 0;
}
// Whoever gets off here at this moment: 1 = walks to the place, 2 = goes on in another part of the network (a crossing), 3 = changes, 0 = does not get there by "arrival".
static int32_t goes_on(const DayCopy *copy, const Ride *ride, int32_t arrival, int32_t *ready, int32_t *is_twin) {
    const int32_t station = ride->alight_station;
    if (!ride->may_alight) return 0;
    if (walk_to_place[station] != NEVER) { int32_t walked = ride->alight_time + walk_to_place[station]; if (scan_direction == DIRECTION_FROM_PLACE && walked < -DAY_SECONDS) walked = -DAY_SECONDS; if (walked == arrival) return 1; }
    const StationState *state = &station_states[station]; const int32_t mode = copy->table->trip_modes[ride->trip], *parts = change_parts[state->change_class];
    *ready = ride->alight_time + parts[mode]; *is_twin = 0;
    if (parts[3]) { if (mode == MODE_TRAIN) *ready += parts[3]; else { state = &station_states[station_twin[station]]; *is_twin = 1; } }
    if (profile_evaluate(state, *ready) != arrival) return 0;
    return station < packed_station_count ? 3 : is_seeded(station, *ready, arrival) ? 2 : 0;
}
// Follows one trip. station, time: there at this moment, for the first ride; arrival: when it has to be at the end. Writes 8 numbers per ride to out: station and
// moment of boarding, station and moment of getting off, seconds on foot to where it is boarded, kind of vehicle, how it goes on (1 to 3, see goes_on),
// and the number of this very vehicle in this part of the network.
// Returns the number of rides, or 0 when the trip was not found again.
#define MOST_RIDES 60
#define ROW 8
EXPORT(follow) int32_t follow(int32_t station, int32_t time, int32_t arrival, int32_t *out) {
    int32_t is_first = 1, is_twin = 0, rides = 0, earliest = time;                   // earliest: when one is really ready here
    for (; rides < MOST_RIDES; rides++) {
        const int32_t *here = change_parts[station_states[station].change_class], extra_off = !is_twin ? here[3] : 0;
        near_walk[station] = 0; for (int32_t at = footpath_offsets[station]; at < footpath_offsets[station + 1]; at++) if (footpath_targets[at] != station) near_walk[footpath_targets[at]] = footpath_seconds[at];
        int32_t found = NEVER, found_how = 0, found_ready = 0, found_twin = 0; Ride boarded = { 0 }, left = { 0 }; int32_t kind = 0, vehicle = 0;
        for (int32_t day = 0; day < 3; day++) {
            const DayCopy *copy = &day_copies[day]; const int32_t forwards = scan_direction == DIRECTION_TO_PLACE, step = forwards ? -1 : 1, *next = onward[copy->table - tables];
            // The first hop that can be boarded at "time" or later. The hops stand by their departure, which from the place is where one gets off.
            int32_t low = copy->first, high = copy->end; const int32_t clock = (forwards ? time : -time) - copy->shift;
            while (low < high) { const int32_t middle = low + (high - low) / 2; if (hop_departure_second(copy->hops, middle) > clock) low = middle + 1; else high = middle; }
            if (forwards) for (; low < copy->end && hop_departure_second(copy->hops, low) >= clock; low++) {}
            for (int32_t position = forwards ? low - 1 : low; position >= copy->first && position < copy->end; position += step) {
                const Ride ride = ride_at(copy, position);
                if ((forwards ? ride.board_time : ride.alight_time) > (found < arrival ? found : arrival)) break;
                const int32_t walk = near_walk[ride.board_station]; if (walk < 0 || !ride.may_board || ride.board_time >= found || copy->seats[ride.trip] > arrival) continue;
                const int32_t mode = copy->table->trip_modes[ride.trip];
                if (is_first) { if (ride.board_time - walk < time) continue; }
                else {
                    const int32_t *there = change_parts[station_states[ride.board_station].change_class], extra = mode == MODE_TRAIN ? there[3] : 0; int32_t between = extra;
                    if (ride.board_station != station) { between = walk; if (there[3] || here[3]) { between = walk - extra_off > extra ? walk - extra_off : extra; if (there[mode] + between - walk < CHANGE_UNIT_LEAST * CHANGE_UNIT_SECONDS) between = CHANGE_UNIT_LEAST * CHANGE_UNIT_SECONDS + walk - there[mode]; } }
                    if (ride.board_time - there[mode] - between < time) continue;
                }
                // Stays in as long as the arrival is still reached; walking to the place goes before a change.
                int32_t how = 0, ready = 0, twin = 0; Ride off = { 0 };
                for (int32_t at = position; at >= copy->first && at < copy->end; at = next[at]) {
                    const Ride later = ride_at(copy, at); if (later.alight_time > arrival) break;
                    int32_t own_ready = 0, own_twin = 0; const int32_t own = goes_on(copy, &later, arrival, &own_ready, &own_twin);
                    if (own) { how = own; ready = own_ready; twin = own_twin; off = later; if (own == 1) break; }
                    if (next[at] < 0) break;
                }
                if (how) { found = ride.board_time; found_how = how; found_ready = ready; found_twin = twin; boarded = ride; left = off; kind = mode; vehicle = 3 * ride.trip + day; }
            }
        }
        const int32_t on_foot = found == NEVER ? 0 : near_walk[boarded.board_station];
        near_walk[station] = -1; for (int32_t at = footpath_offsets[station]; at < footpath_offsets[station + 1]; at++) near_walk[footpath_targets[at]] = -1;
        if (found == NEVER) { if (time == earliest) return 0; time = earliest; rides--; continue; }
        int32_t *row = out + ROW * rides; row[0] = boarded.board_station; row[1] = boarded.board_time; row[2] = left.alight_station; row[3] = left.alight_time; row[4] = on_foot; row[5] = kind; row[6] = found_how; row[7] = vehicle;
        if (found_how != 3) return rides + 1;
        station = left.alight_station; earliest = found_ready; is_twin = found_twin; is_first = 0;
        time = latest_ready(&station_states[is_twin ? station_twin[station] : station], earliest, arrival);
    }
    return 0;
}
EXPORT(seeded) int32_t seeded(int32_t station, int32_t time, int32_t arrival) { return is_seeded(station, time, arrival); }
EXPORT(walk_of) int32_t walk_of(int32_t station) { return walk_to_place[station]; }

// ---- what if a line did not run (web/without.js) ---------------------------------------------------------------------
// The stop after the one where this ride is boarded, or -1. kind: of vehicle.
EXPORT(next_stop) int32_t next_stop(int32_t station, int32_t moment, int32_t kind) {
    for (int32_t day = 0; day < 3; day++) {
        const DayCopy *copy = &day_copies[day];
        for (int32_t position = copy->first; position < copy->end; position++) {
            const Ride ride = ride_at(copy, position);
            if (ride.board_station == station && ride.board_time == moment && ride.may_board && copy->table->trip_modes[ride.trip] == kind) return ride.alight_station;
        }
    }
    return -1;
}
// To be called before a search: nobody can get on or off a vehicle of this kind that goes from one station to the other next, on its whole way through this part of the
// network. Stations as next_stop and follow name them for this direction. Returns how many trips of all days that are, or -1 when memory ran out. The next load brings them back.
EXPORT(take_out) int32_t take_out(int32_t direction, int32_t board, int32_t next, int32_t kind) {
    const uint32_t from = (uint32_t)(direction == DIRECTION_TO_PLACE ? board : next), to = (uint32_t)(direction == DIRECTION_TO_PLACE ? next : board); int32_t all = 0;
    for (int32_t number = 0; number < table_count; number++) {
        const Table *table = &tables[number]; uint8_t *is_out = allocate((size_t)table->trip_count + 1); if (!is_out) return -1;
        for (int32_t trip = 0; trip < table->trip_count; trip++) is_out[trip] = 0;
        for (int32_t round = 0; round < 2; round++) for (int32_t position = 0; position < table->hop_count; position++) {
            uint32_t *hop = table->hops + 3 * (size_t)position; const int32_t trip = (int32_t)((hop[1] >> 22) | (((hop[2] >> 18) & 0x1FFF) << 10));
            if (round) { if (is_out[trip]) hop[1] &= ~(3u << 20); }
            else if (!is_out[trip] && (hop[0] & TWENTY_BITS) == from && (hop[1] & TWENTY_BITS) == to && table->trip_modes[trip] == kind) { is_out[trip] = 1; all++; }
        }
    }
    return all;
}
