// How much of the gain of longer walks a selection of them keeps, and what it costs. repair INPUT_FOLDER TILE,TILE,... REFERENCE CHOICE CHOICE ...
// A choice is <metres><selection><percent>, e.g. 2000l100: see select_walks.h; percent stretches the estimated walks. The first is the
// reference. "+4000u" behind a choice: fuller lists for the tiles and the place, see fuller_lists; "+4000v": beyond half of it trains only;
// 0a100: today's walks. With 'p' only the place's own list grows: all served stops up to the limit from its tile. Printed per choice: what changes against today's walks, and what the reference still has more than the choice.
#include ENGINE
#include "inputs.h"
#include "far_walks.h"
#include "select_walks.h"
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
    load_inputs(arguments[1], 0); load_stations(arguments[1]); int32_t places[64]; const int place_count = parse_places(arguments[2], places, 64), choices = count - 3;
    Container tiles = read_container(arguments[1], "tiles.bin"); int32_t number; residents = stream(&tiles, "population", &number); h3_high = stream(&tiles, "h3_high", &number);
    for (int value = 0; value <= 1440; value++) { while (step_of[value] < 15 && value >= BORDERS[step_of[value]]) step_of[value]++; }
    Walks all[16]; static Lists lists[16]; int place_metres[16], place_percent = 100; int32_t *near_stations = malloc(4 << 20), *near_seconds = malloc(4 << 20);
    for (int c = 0; c < choices; c++) { char kind; int metres, percent; if (sscanf(arguments[3 + c], "%d%c%d", &metres, &kind, &percent) != 3) return 1;
        
        place_metres[c] = kind == 'p' ? metres : 0; if (kind == 'p') { all[c] = (Walks){ (int32_t *)short_offsets, (int32_t *)short_targets, (int32_t *)short_seconds, 0 }; place_percent = percent; lists[c] = (Lists){ (int32_t *)access_offsets, (int32_t *)access_stations, access_seconds, 0 }; continue; }
        const char *plus = strchr(arguments[3 + c], '+'); lists[c] = (Lists){ (int32_t *)access_offsets, (int32_t *)access_stations, access_seconds, access_offsets[tile_count] };
        if (plus) { int list_metres; char list_kind; if (sscanf(plus, "+%d%c", &list_metres, &list_kind) != 2) return 1; find_lines(arguments[1], "weekday", 50); lists[c] = fuller_lists(list_metres, list_kind == 'v' ? list_metres / 2 : 0); printf("%s: lists of the tiles %lld, today %d\n", arguments[3 + c], (long long)lists[c].count, access_offsets[tile_count]); }
        if (!metres) { all[c] = (Walks){ (int32_t *)short_offsets, (int32_t *)short_targets, (int32_t *)short_seconds, 0 }; continue; }
        Walks more = long_walks(metres, kind == 't' ? by_train : kind == 'm' ? (half_reach = metres / 2.0, far_by_train) : 0); if (kind != 'a' && kind != 't') { find_lines(arguments[1], "weekday", kind == 'l' ? 0 : kind == 'h' ? 50 : 80); more = select_lines(&more); }
        for (int64_t at = 0; at < more.count; at++) more.seconds[at] = more.seconds[at] * percent / 100; all[c] = with_short(&more); printf("%s: %lld walks more\n", arguments[3 + c], (long long)more.count); fflush(stdout); }
    uint16_t *base = malloc(48 * (size_t)tile_count), *full = malloc(48 * (size_t)tile_count), *now = malloc(48 * (size_t)tile_count);
    for (int index = 0; index < place_count; index++) { const int32_t place = places[index]; walk_straight(place);
        for (int direction = 0; direction < 2; direction++) for (int c = -1; c < choices; c++) { char label[200]; uint16_t *into = c < 0 ? base : c == 0 ? full : now;
            use_walks(c < 0 ? 0 : 2, 0, c < 0 ? 0 : &all[c]); 
            const int32_t *offsets = c < 0 ? access_offsets : lists[c].offsets, *stations = c < 0 ? access_stations : lists[c].stations, *seconds = c < 0 ? access_seconds : lists[c].seconds;
            int32_t near = 0; for (; near < offsets[place + 1] - offsets[place]; near++) { near_stations[near] = stations[offsets[place] + near]; near_seconds[near] = seconds[offsets[place] + near]; }
            if (c >= 0 && place_metres[c]) near = more_near_place(place, place_metres[c], place_percent, near_stations, near_seconds, near);
            double started = now_seconds(); if (scan(direction, near, near_stations, near_seconds, 1) < 0) stop("scan", ""); double middle = now_seconds();
            evaluate_tiles(tile_count, offsets, stations, seconds, direct_walk, 0, into); double end = now_seconds();
            snprintf(label, sizeof label, "%d %s %s search %.2f tiles %.2f", place, direction ? "from" : "to", c < 0 ? "today" : arguments[3 + c], middle - started, end - middle); if (c < 0) { printf("%s\n", label); continue; }
            compare(label, base, into); if (c) compare("    MISSED", now, full); } }
    return 0;
}
