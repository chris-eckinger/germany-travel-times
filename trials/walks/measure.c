// What longer walks between stops change. measure INPUT_FOLDER METRES,METRES,... TILE,TILE,...
// Prints per place, direction, limit and kind of use (rides: between two rides only; all: also at the start and the end) the seconds of
// the search and how far the hourly values of all tiles change.
#include ENGINE
#include "inputs.h"
#include "far_walks.h"
static const int BORDERS[] = { 15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440 };
static uint8_t step_of[1441];
static const uint32_t *residents, *h3_high;
static void compare(const char *label, const uint16_t *before, const uint16_t *after) {
    double area[4] = { 0 }, area_step[4] = { 0 }, people[4] = { 0 }, people_step[4] = { 0 }, people_minutes[4] = { 0 }, near = 0, near_step = 0; static double gains[1441]; memset(gains, 0, sizeof gains); int64_t worse = 0; double day_people = 0, day_step = 0;
    struct { int gain, tile, hour; } top[3] = { { 0, 0, 0 } };
    for (int32_t tile = 0; tile < tile_count; tile++) { const double a = (h3_high[tile] >> 20 & 15) == 8 ? 7 : 1, p = residents[tile]; int sum_before = 0, sum_after = 0, best = 0, best_hour = 0;
        for (int hour = 0; hour < 24; hour++) { const int b = before[24 * (size_t)tile + hour], n = after[24 * (size_t)tile + hour], part = hour < 5 ? 0 : hour >= 6 && hour < 20 ? 1 : 2, step = step_of[b] != step_of[n];
            area[part] += a; people[part] += p; if (step) { area_step[part] += a; people_step[part] += p; } people_minutes[part] += p * (b - n); if (n > b) worse++; else gains[b - n] += p; if (b < 120) { near += p; if (step) near_step += p; }
            sum_before += b; sum_after += n; if (b - n > best) { best = b - n; best_hour = hour; } }
        day_people += p; if (step_of[sum_before / 24] != step_of[sum_after / 24]) day_step += p;
        if (p >= 300 && best > top[2].gain) { int at = 2; while (at > 0 && best > top[at - 1].gain) { top[at] = top[at - 1]; at--; } top[at].gain = best; top[at].tile = tile; top[at].hour = best_hour; } }
    for (int part = 0; part < 3; part++) { area[3] += area[part]; area_step[3] += area_step[part]; people[3] += people[part]; people_step[3] += people_step[part]; people_minutes[3] += people_minutes[part]; }
    double changed = 0, above5 = 0, above15 = 0, above60 = 0, run = 0; int middle = 0, high = 0; for (int gain = 1; gain <= 1440; gain++) { changed += gains[gain]; if (gain >= 5) above5 += gains[gain]; if (gain >= 15) above15 += gains[gain]; if (gain >= 60) above60 += gains[gain]; }
    for (int gain = 1; gain <= 1440; gain++) { run += gains[gain]; if (!middle && run >= changed / 2) middle = gain; if (!high && run >= changed * .95) high = gain; }
    printf("%s | step area %.2f night %.2f day %.2f | step people %.2f night %.2f day %.2f | base<2h %.2f | 24h mean %.2f | people: changed %.2f >=5 %.2f >=15 %.2f >=60 %.2f | mean min %.2f night %.2f day %.2f | of changed median %d p95 %d | worse %lld | top", label,
        100 * area_step[3] / area[3], 100 * area_step[0] / area[0], 100 * area_step[1] / area[1], 100 * people_step[3] / people[3], 100 * people_step[0] / people[0], 100 * people_step[1] / people[1], 100 * near_step / near, 100 * day_step / day_people,
        100 * changed / people[3], 100 * above5 / people[3], 100 * above15 / people[3], 100 * above60 / people[3], people_minutes[3] / people[3], people_minutes[0] / people[0], people_minutes[1] / people[1], middle, high, (long long)worse);
    for (int at = 0; at < 3; at++) printf(" %d@%d:%d(%d>%d;%.4f,%.4f)", top[at].gain, top[at].tile, top[at].hour, before[24 * (size_t)top[at].tile + top[at].hour], after[24 * (size_t)top[at].tile + top[at].hour], tile_latitude[top[at].tile] / 1e7, tile_longitude[top[at].tile] / 1e7);
    printf("\n"); fflush(stdout);
}
int main(int count, char **arguments) {
    if (count < 4) return 1;
    load_inputs(arguments[1], 0); load_stations(arguments[1]); int32_t places[64], limits[8]; const int limit_count = parse_places(arguments[2], limits, 8), place_count = parse_places(arguments[3], places, 64);
    Container tiles = read_container(arguments[1], "tiles.bin"); int32_t number; residents = stream(&tiles, "population", &number); h3_high = stream(&tiles, "h3_high", &number);
    for (int value = 0; value <= 1440; value++) { while (step_of[value] < 15 && value >= BORDERS[step_of[value]]) step_of[value]++; }
    far_states = allocate_for_engine(sizeof(StationState) * (size_t)station_count); for (int32_t s = 0; s < station_count; s++) far_states[s].change_class = 0; empty_station_states();
    Walks more[8], all[8]; int32_t with_service = 0; for (int32_t s = 0; s < station_count; s++) with_service += served[s];
    printf("served stops %d, walks today %d\n", with_service, short_offsets[station_count]);
    for (int l = 0; l < limit_count; l++) { more[l] = long_walks(limits[l], 0); all[l] = with_short(&more[l]); printf("limit %d m: %lld walks more\n", limits[l], (long long)more[l].count); } fflush(stdout);
    uint16_t *base = malloc(48 * (size_t)tile_count), *now = malloc(48 * (size_t)tile_count);
    for (int index = 0; index < place_count; index++) { const int32_t place = places[index], first = access_offsets[place], length = access_offsets[place + 1] - first; walk_straight(place);
        for (int direction = 0; direction < 2; direction++) for (int run = 0; run < 1 + 2 * limit_count; run++) { const int l = (run - 1) / 2, kind = run ? 1 + (run - 1) % 2 : 0; char label[200];
            use_walks(kind, &more[l], &all[l]); double started = now_seconds(); if (scan(direction, length, access_stations + first, access_seconds + first, 1) < 0) stop("scan", ""); double seconds = now_seconds() - started;
            evaluate_tiles(tile_count, access_offsets, access_stations, access_seconds, direct_walk, 0, run ? now : base);
            snprintf(label, sizeof label, "%d %s %d %s %.2fs", place, direction ? "from" : "to", run ? limits[l] : 500, kind == 0 ? "today" : kind == 1 ? "rides" : "all", seconds); if (run) compare(label, base, now); else { printf("%s checksum %016llx\n", label, (unsigned long long)checksum(base, 48 * (size_t)tile_count)); fflush(stdout); } } }
    return 0;
}
