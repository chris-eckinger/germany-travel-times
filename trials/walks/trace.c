// The quickest journey between two tiles, leaving at one moment, with today's walks and with longer ones, in words.
//   trace INPUT_FOLDER METRES FROM_TILE TO_TILE HH:MM [FROM_TILE TO_TILE HH:MM ...]
// A plain search forwards over the hops, by the engine's rules (one walk between two rides; the walk at the start and the end may go on
// from a stop of the tile's list along one more walk). The extra times of the largest stations are left out.
#include ENGINE
#include "inputs.h"
#include "far_walks.h"
static uint32_t *name_offsets; static char *names; static const char *name_of(int32_t s) { static char text[4][200]; static int turn; char *into = text[turn = (turn + 1) & 3]; snprintf(into, 200, "%.*s", (int)(name_offsets[s + 1] - name_offsets[s]), names + name_offsets[s]); return into; }
typedef struct { int32_t ready, from, trip, walk; } Reach;       // ready at the station; from: where the ride ended (-1: the start); trip: its trip
static void clock_text(int32_t t, char *into) { sprintf(into, "%02d:%02d", t / 3600 % 24, t / 60 % 60); }
static void trace(int32_t from, int32_t to, int32_t start) {
    static Reach *reach; static int32_t *ends, *board_at, *board_time, *board_from; static uint8_t *aboard; const int32_t trips = day_copies[1].trip_count;
    if (!reach) { reach = malloc(sizeof(Reach) * (size_t)station_count); ends = malloc(4 * (size_t)station_count); board_at = malloc(8 * (size_t)trips); board_time = malloc(8 * (size_t)trips); board_from = malloc(8 * (size_t)trips); aboard = malloc(2 * (size_t)trips); }
    typedef struct { int32_t trip, board, board_time, alight, alight_time, came_from, came_walk; } Leg; static Leg *arrivals; static int32_t *leg_of; if (!arrivals) { arrivals = malloc(sizeof(Leg) * 4000000); leg_of = malloc(4 * (size_t)station_count); } int32_t legs = 0;
    for (int32_t s = 0; s < station_count; s++) { reach[s] = (Reach){ NEVER, -1, -1, 0 }; ends[s] = NEVER; } memset(aboard, 0, 2 * (size_t)trips); static int32_t *trip_came, *trip_walk; if (!trip_came) { trip_came = malloc(8 * (size_t)trips); trip_walk = malloc(8 * (size_t)trips); }
    for (int32_t at = access_offsets[from]; at < access_offsets[from + 1]; at++) { const int32_t s = access_stations[at], w = access_seconds[at]; if (start + w < reach[s].ready) reach[s] = (Reach){ start + w, -1, -1, w }; for (int32_t f = footpath_offsets[s]; f < footpath_offsets[s + 1]; f++) { const int32_t n = footpath_targets[f], t = w + footpath_seconds[f]; if (start + t < reach[n].ready) reach[n] = (Reach){ start + t, -1, s, t }; } }
    for (int32_t at = access_offsets[to]; at < access_offsets[to + 1]; at++) { const int32_t s = access_stations[at], w = access_seconds[at]; if (w < ends[s]) ends[s] = w; for (int32_t f = footpath_offsets[s]; f < footpath_offsets[s + 1]; f++) if (w + footpath_seconds[f] < ends[footpath_targets[f]]) ends[footpath_targets[f]] = w + footpath_seconds[f]; }
    int32_t best = NEVER, best_leg = -1;
    for (int day = 0; day < 2; day++) { const DayCopy *copy = &day_copies[1]; const int32_t shift = day * DAY_SECONDS;
        for (int32_t p = copy->end - 1; p >= copy->first; p--) { const uint32_t *hop = copy->hops + 3 * (size_t)p; const int32_t leaves = (int32_t)(hop[2] & EIGHTEEN_BITS) + shift; if (leaves < start) continue; if (leaves > best) break;
            int32_t ride = (int32_t)((hop[0] >> 20) | ((hop[2] >> 31) << 12)); if (ride == LONG_RIDE_MARK) ride = long_ride_of(copy->table, p); const int32_t trip = (int32_t)((hop[1] >> 22) | (((hop[2] >> 18) & 0x1FFF) << 10)), key = trip + day * trips, a = (int32_t)(hop[0] & TWENTY_BITS), b = (int32_t)(hop[1] & TWENTY_BITS), mode = copy->table->trip_modes[trip];
            if (!aboard[key] && (hop[1] >> 20 & 1) && reach[a].ready < NEVER && reach[a].ready + (reach[a].from < 0 ? 0 : change_parts[station_states[a].change_class][mode]) <= leaves) { aboard[key] = 1; board_at[key] = a; board_time[key] = leaves; trip_came[key] = reach[a].from; trip_walk[key] = reach[a].walk; }
            if (!aboard[key] || !(hop[1] >> 21 & 1)) continue;
            const int32_t arrives = leaves + ride, ready = arrives + change_parts[station_states[b].change_class][mode]; int32_t leg = -1;
            #define LEG() (leg >= 0 ? leg : (arrivals[legs] = (Leg){ key, board_at[key], board_time[key], b, arrives, trip_came[key], trip_walk[key] }, leg = legs++))
            if (ends[b] < NEVER && arrives + ends[b] < best) { best = arrives + ends[b]; best_leg = LEG(); }
            if (legs > 3990000) stop("too many legs", "");
            if (ready < reach[b].ready) { reach[b] = (Reach){ ready, LEG(), 0, 0 }; }
            for (int32_t f = footpath_offsets[b]; f < footpath_offsets[b + 1]; f++) { const int32_t n = footpath_targets[f]; if (ready + footpath_seconds[f] < reach[n].ready) reach[n] = (Reach){ ready + footpath_seconds[f], LEG(), 0, footpath_seconds[f] }; } } }
    if (best_leg < 0) { printf("   no connection\n"); return; }
    int32_t chain[64], n = 0; for (int32_t l = best_leg; l >= 0 && n < 64; l = arrivals[l].came_from) chain[n++] = l;
    char x[16], y[16]; printf("   %d min:", (best - start) / 60); while (n--) { const Leg *leg = &arrivals[chain[n]]; clock_text(leg->board_time, x); clock_text(leg->alight_time, y); if (leg->came_walk) printf(" walk %d min,", (leg->came_walk + 59) / 60); printf(" %s %s - %s %s%s;", x, name_of(leg->board), y, name_of(leg->alight), leg->trip >= trips ? " (next day)" : ""); } printf(" walk %d min\n", ends[arrivals[best_leg].alight] / 60);
}
int main(int count, char **arguments) {
    if (count < 6) return 1;
    load_inputs(arguments[1], 0); load_stations(arguments[1]); name_offsets = read_plain(arguments[1], "st_name_offsets.bin"); names = read_plain(arguments[1], "st_names_utf8.bin");
    Walks more = long_walks(atoi(arguments[2]), 0), all = with_short(&more);
    for (int at = 3; at + 2 < count; at += 3) { const int32_t from = atoi(arguments[at]), to = atoi(arguments[at + 1]); int h, m; if (sscanf(arguments[at + 2], "%d:%d", &h, &m) != 2) return 1;
        printf("%d (%.4f,%.4f) to %d (%.4f,%.4f) leaving %s\n", from, tile_latitude[from] / 1e7, tile_longitude[from] / 1e7, to, tile_latitude[to] / 1e7, tile_longitude[to] / 1e7, arguments[at + 2]);
        use_walks(0, 0, 0); trace(from, to, h * 3600 + m * 60); use_walks(2, 0, &all); trace(from, to, h * 3600 + m * 60); fflush(stdout); }
    return 0;
}
