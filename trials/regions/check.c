// Compares the search in three stages (the place's region, the shared table, every region by itself) with the full search, at every station and hour, with the
// rules and the profiles of engine.c. Both directions. Usage: check <dump> <regions.i4> <window from export> station [station ...]
#include "../../engine/engine.c"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
typedef struct { int32_t from, to, departure, arrival, seat, seat_behind, region; uint8_t board, alight, mode, shared; } Out;
static double now_seconds(void) { struct timespec m; clock_gettime(CLOCK_MONOTONIC, &m); return m.tv_sec + m.tv_nsec * 1e-9; }
static void *load(const char *folder, const char *name, size_t *bytes) { char path[4096]; snprintf(path, sizeof path, "%s%s", folder, name); FILE *f = fopen(path, "rb"); if (!f) { perror(path); exit(1); } fseek(f, 0, SEEK_END); *bytes = (size_t)ftell(f); fseek(f, 0, SEEK_SET); void *b = malloc(*bytes + 16); if (fread(b, 1, *bytes, f) != *bytes) exit(1); fclose(f); return b; }
static void *load_either(const char *folder, const char *name, const char *other, size_t *bytes) { char path[4096]; snprintf(path, sizeof path, "%s%s", folder, name); FILE *f = fopen(path, "rb"); if (f) fclose(f); return load(folder, f ? name : other, bytes); }     // the two layouts, see window.h
static int32_t *seats_of, *value_of, *true_value; static const Out *rides; static int32_t ride_count; static size_t looked_at; static const int32_t *region_of;
static inline int32_t behind(const Out *r, int32_t best) {     // the best arrival for somebody who sits in the ride, given the best for staying on
    if (!r->alight) return best;
    if (walk_to_place[r->to] != NEVER) { int32_t walked = r->arrival + walk_to_place[r->to]; if (scan_direction == DIRECTION_FROM_PLACE && walked < -86400) walked = -86400; if (walked < best) best = walked; }
    const StationState *state = &station_states[r->to]; const int32_t *parts = change_parts[state->change_class]; int32_t ready = r->arrival + parts[r->mode];
    if (parts[3]) { if (r->mode == MODE_TRAIN) ready += parts[3]; else state = &station_states[station_twin[r->to]]; }
    const int32_t change = profile_evaluate(state, ready); return change < best ? change : best;
}
// The engine's profiles must grow in falling order of departure, so every stage starts with empty ones; only the values of the crossing rides (value_of) are handed on.
// 0: everything. 1: the place's region "home", values of the rides that enter it. 2: the shared table, values of all crossing rides. 3: all regions with the crossing rides' values fixed.
static void run_stage(int stage, int32_t home, int32_t seats) {
    if (!profile_memory_start) profile_memory_start = heap_top; discard_profiles(); for (int32_t s = 0; s < seats; s++) seats_of[s] = NEVER;
    const int reversed = scan_direction == DIRECTION_FROM_PLACE;
    for (int32_t at = 0; at < ride_count; at++) {
        const Out *r = &rides[at]; Out turned;
        if (reversed) { r = &rides[ride_count - 1 - at]; turned = (Out){r->to, r->from, -r->arrival, -r->departure, r->seat_behind, r->seat, r->region, r->alight, r->board, r->mode, r->shared}; r = &turned; }      // as in engine.c: the same scan on the time-reversed timetable
        const int crossing = r->region < 0;
        if (stage == 1 && !(r->region == home || (crossing && region_of[r->to] == home))) continue;
        if (stage == 2 && !r->shared) continue;
        looked_at++;
        int32_t best = seats_of[r->seat_behind];
        if (stage == 0 || stage == 2 || !crossing) { if (r->seat != r->seat_behind && seats_of[r->seat] < best && stage == 0) best = seats_of[r->seat]; best = behind(r, best); }
        if (stage == 1 && crossing) { value_of[at] = behind(r, best); continue; }
        if (stage == 2 && crossing) { if (value_of[at] < best) best = value_of[at]; value_of[at] = best; }
        if (stage == 3 && crossing) best = value_of[at];
        if (stage == 0 && true_value) true_value[at] = best;
        if (best == NEVER) continue;
        seats_of[r->seat] = best; if (r->board) board(&station_states[r->from], r->from, r->departure, r->mode, best);
    }
}
// For finding faults: a best journey of the full search, with the values the stages have at the crossing rides (environment TRACE="station hour").
static void show_way(int32_t station, int hour, const int32_t *offsets, const int32_t *targets, const int32_t *seconds) {
    int32_t best = -1; for (int32_t at = ride_count - 1; at >= 0; at--) { const Out *r = &rides[at]; if (r->departure < hour * 3600 || r->from != station || !r->board) continue; if (best < 0 || true_value[at] < true_value[best]) best = at; }
    if (best < 0) return; const int32_t v = true_value[best]; printf("station %d hour %d: arrival %d\n", station, hour, v); int32_t at = best; int fresh = 1;
    for (int guard = 0; guard < 2000; guard++) {
        const Out *r = &rides[at]; const int crossing = r->region < 0;
        if (fresh || crossing || r->shared) printf("  %s %d (%d) %d -> %d (%d) %d mode %d %s%s flags %d%d value in stages %d\n", fresh ? "board" : "stay ", r->from, region_of[r->from], r->departure, r->to, region_of[r->to], r->arrival, r->mode, crossing ? "crossing " : "", r->shared ? "shared" : "", r->board, r->alight, crossing ? value_of[at] : 0);
        fresh = 0; int32_t next = -1; for (int32_t b = at - 1; b >= 0 && rides[b].departure < r->arrival + 86400; b--) if (rides[b].seat == r->seat_behind) { next = b; break; }
        if (next >= 0 && true_value[next] == v) { at = next; continue; }
        printf("  off   %d (%d) %d mode %d\n", r->to, region_of[r->to], r->arrival, r->mode); if (walk_to_place[r->to] != NEVER && r->arrival + walk_to_place[r->to] == v) { printf("  there\n"); return; }
        const int32_t *parts = change_parts[station_states[r->to].change_class]; next = -1;
        for (int32_t b = at - 1; b >= 0; b--) { const Out *q = &rides[b]; if (!q->board || true_value[b] != v || q->departure < r->arrival) continue; int32_t walk = q->from == r->to ? 0 : NEVER; for (int32_t f = offsets[r->to]; f < offsets[r->to + 1]; f++) if (targets[f] == q->from && seconds[f] < walk) walk = seconds[f]; if (walk == NEVER) continue;
            const int32_t *on = change_parts[station_states[q->from].change_class]; const int32_t more = (r->mode == MODE_TRAIN ? parts[3] : 0) + (q->mode == MODE_TRAIN ? on[3] : 0); if (r->arrival + parts[r->mode] + on[q->mode] + (walk > more ? walk : more) <= q->departure) { next = b; break; } }
        if (next < 0) { printf("  no way on found\n"); return; } at = next; fresh = 1;
    }
}
int main(int count, char **a) {
    size_t bytes; const int32_t *offsets = load_either(a[1], "/stations/offsets.i4", "/fp_offsets.i4", &bytes); const int32_t stations = (int32_t)(bytes / 4) - 1; const int32_t *targets = load_either(a[1], "/stations/targets.i4", "/fp_targets.i4", &bytes), *seconds = load_either(a[1], "/stations/seconds.i4", "/fp_seconds.i4", &bytes);
    if (set_stations(stations, offsets, targets, seconds)) return 1; const uint8_t *rows_of = load_either(a[1], "/stations/change_row.u1", "/change_row.u1", &bytes); const int32_t *rows = load_either(a[1], "/stations/change_rows.i4", "/change_rows.i4", &bytes); if (set_change_times(rows_of, (int32_t)(bytes / 16), rows)) return 1;
    region_of = load(a[2], "", &bytes); const int32_t *head = load(a[3], "", &bytes); ride_count = head[0]; rides = (const Out *)(head + 4); seats_of = malloc(4 * (size_t)head[1]); value_of = malloc(4 * (size_t)ride_count);
    if (getenv("TRACE")) true_value = malloc(4 * (size_t)ride_count);
    uint16_t *full = malloc(48 * (size_t)stations); long long all_hours = 0, all_slower = 0, all_faster = 0;
    for (int both = 0; both < 2 * (count - 4); both++) {
        const int argument = 4 + both / 2;
        const int32_t place = atoi(a[argument]); double took[2]; size_t steps[2]; long long hours = 0, slower = 0, faster = 0; int most = 0;
        for (int way = 0; way < 2; way++) {
            scan_direction = both % 2 ? DIRECTION_FROM_PLACE : DIRECTION_TO_PLACE; hourly_minutes_ready = 0; looked_at = 0;
            for (int32_t s = 0; s < stations; s++) walk_to_place[s] = NEVER; walk_to_place[place] = 0; for (int32_t f = offsets[place]; f < offsets[place + 1]; f++) if (seconds[f] < walk_to_place[targets[f]]) walk_to_place[targets[f]] = seconds[f];
            for (int32_t r = 0; r < ride_count; r++) value_of[r] = NEVER;
            double began = now_seconds(); if (way == 0) run_stage(0, 0, head[1]); else for (int stage = 1; stage < 4; stage++) run_stage(stage, region_of[place], head[1]); took[way] = now_seconds() - began; steps[way] = looked_at;
            const uint16_t *h = hourly(); if (way == 0) { memcpy(full, h, 48 * (size_t)stations); continue; }
            for (size_t i = 0; i < 24 * (size_t)stations; i++) { if (full[i] == 1440 && h[i] == 1440) continue; hours++; if (h[i] > full[i]) { slower++; if (h[i] - full[i] > most) most = h[i] - full[i]; if (getenv("SHOW") && slower % atoi(getenv("SHOW")) == 0) printf("  station %d (region %d) hour %d: %d instead of %d\n", (int)(i / 24), region_of[i / 24], (int)(i % 24), h[i], full[i]); } else if (h[i] < full[i]) faster++; }
        }
        if (getenv("TRACE") && both % 2 == 0) { int s, h; if (sscanf(getenv("TRACE"), "%d %d", &s, &h) == 2) show_way(s, h, offsets, targets, seconds); }
        printf("%s place %d (region %d): %lld station-hours, slower %lld (%.4f%%, at most %d min), faster %lld; full %.1f s, stages %.1f s\n", both % 2 ? "from" : "to  ", place, region_of[place], hours, slower, 100.0 * slower / hours, most, faster, took[0], took[1]); fflush(stdout);
        all_hours += hours; all_slower += slower; all_faster += faster;
    }
    printf("together: slower %.5f%% of %lld, faster %lld\n", 100.0 * all_slower / all_hours, all_hours, all_faster); return 0;
}
