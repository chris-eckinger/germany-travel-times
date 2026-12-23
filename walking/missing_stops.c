// Which tiles lack a good stop? No tile may take longer than another tile plus the way there. From many random places, in both directions, the finished
// times are spread from tile to tile over the network of paths, so one pass finds every tile that is too slow, and the tile whose stop it lacks.
//   missing_stops INPUTS TILE_WAYS PLACES SEED MINUTES [OUTPUT]
//     INPUTS: folder as for trials/useless-walks (tiles.bin, footpaths.bin, stations.bin, the four kinds of day), here from missing_stops.py; residents.bin: u32 per tile
//     TILE_WAYS: tile_ways.bin of build_walking_tables --tile-ways        PLACES: half of them any tile, half drawn by residents
//     OUTPUT: the stops that tiles lack by MINUTES or more (mean of the day), as records (tile, station) for build_walking_tables --wanted-walks
//   A tile without any trip all day is no example for others: its 1440 minutes are only the cap.
//   Environment: KINDS=0,3 (Monday to Thursday and Sunday, taken in turn over the places), JOBS=4
//   PLACE_LIST=<file>: these tiles (i32) are the places, SEED counts for nothing
// It always prints how many residents live in tiles that are too slow. For an honest check take a SEED that played no part in choosing the stops.
#include "page_engine.c"
#include "../trials/walks/inputs.h"
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>
enum { WAYS = 10, HOURS = 24, WALK_CM_PER_MINUTE = 8000 };
static const int LIMITS[] = { 5, 10, 20, 30, 60 };
enum { LIMIT_COUNT = 5, LONGEST = 200 };
static const float ENOUGH = 2, GAIN = 1;                            // minutes: a tile gets stops until it is that close, and only stops that help that much
typedef struct { int32_t station, seconds, before; } Addition;
static uint64_t state; static double chance(void) { state += 0x9E3779B97F4A7C15ull; uint64_t v = state; v = (v ^ v >> 30) * 0xBF58476D1CE4E5B9ull; v = (v ^ v >> 27) * 0x94D049BB133111EBull; return (double)((v ^ v >> 31) >> 11) / 9007199254740992.0; }
static void *shared(size_t bytes) { void *at = mmap(0, bytes, PROT_READ | PROT_WRITE, MAP_SHARED | MAP_ANONYMOUS, -1, 0); if (at == MAP_FAILED) stop("no memory", ""); return at; }
static float day_mean(int32_t direction, int32_t count, const int32_t *stations, const int32_t *seconds) {
    uint16_t minutes[HOURS]; int sum = 0; if (direction == DIRECTION_TO_PLACE) every_second_means_to_place(count, stations, seconds, NEVER, minutes); else every_second_means_from_place(count, stations, seconds, NEVER, minutes);
    for (int hour = 0; hour < HOURS; hour++) sum += minutes[hour] < 1440 ? minutes[hour] : 1440;
    return sum / (float)HOURS;
}
static int by_number(const void *one, const void *other) { const uint64_t a = *(const uint64_t *)one, b = *(const uint64_t *)other; return (a > b) - (a < b); }
static void take_walks(void) {
    if (begin_walks(tile_count, access_offsets[tile_count])) stop("begin_walks", "");
    for (int32_t first = 0; first < tile_count; first += 16384) if (add_walks(tile_count - first < 16384 ? tile_count - first : 16384, access_offsets + first, access_stations, access_seconds)) stop("add_walks", "");
}
int main(int count, char **arguments) {
    if (count < 6) stop("missing_stops INPUTS TILE_WAYS PLACES SEED MINUTES [OUTPUT]", "");
    const int place_count = atoi(arguments[3]); const float least = (float)atof(arguments[5]); state = strtoull(arguments[4], 0, 10) * 7919 + 1; const char *output = count > 6 ? arguments[6] : 0;
    int kinds[4], kind_count = parse_places(getenv("KINDS") ? getenv("KINDS") : "0,3", kinds, 4), jobs = getenv("JOBS") ? atoi(getenv("JOBS")) : 4;
    // Residents and places are the same for every kind of day.
    Container tiles = read_container(arguments[1], "tiles.bin"); int32_t total, number; stream(&tiles, "latitude_e7", &total); const uint32_t *people = stream(&tiles, "population", &number);
    if (!people) { Container more = read_container(arguments[1], "residents.bin"); if (more.size != 4 * (size_t)total) stop("residents.bin does not belong to these tiles", ""); people = (uint32_t *)more.bytes; }
    double residents = 0; for (int32_t tile = 0; tile < total; tile++) residents += people[tile];
    int32_t *places = malloc(4 * (size_t)place_count);
    for (int at = 0; at < place_count; at++) {
        if (at / kind_count % 2 == 0) { places[at] = (int32_t)(chance() * total); continue; }
        double wanted = chance() * residents; int32_t tile = 0; while (tile < total - 1 && (wanted -= people[tile]) >= 0) tile++; places[at] = tile;
    }
    if (getenv("PLACE_LIST")) { FILE *list = fopen(getenv("PLACE_LIST"), "rb"); if (!list || fread(places, 4, place_count, list) != (size_t)place_count) stop("could not read", getenv("PLACE_LIST")); fclose(list); }
    FILE *file = fopen(arguments[2], "rb"); uint32_t *snap = malloc(4 * (size_t)total), *ways = malloc(8 * (size_t)WAYS * total);
    if (!file || fread(snap, 4, total, file) != (size_t)total || fread(ways, 8 * WAYS, total, file) != (size_t)total || fgetc(file) != EOF) stop("could not read", arguments[2]);
    fclose(file);
    const int runs = 2 * place_count; float *best = shared(4 * (size_t)total * jobs), *most = shared(4 * (size_t)total * jobs); double *shares = shared(8 * LIMIT_COUNT * (size_t)jobs * kind_count);
    for (int kind = 0; kind < kind_count; kind++) {
        fflush(0);
        if (!fork()) {                                              // the engine holds one kind of day; a process of its own gives the memory back
            load_inputs(arguments[1], kinds[kind]); take_walks();
            for (int job = 0; job < jobs; job++) if (!fork()) {
                uint16_t *minutes = malloc(2 * HOURS * (size_t)total); float *time = malloc(4 * (size_t)total), *spread = malloc(4 * (size_t)total);
                int32_t *source = malloc(4 * (size_t)total), *queue = malloc(4 * (size_t)total); uint8_t *waiting = malloc(total); float *smallest = best + (size_t)total * job, *largest = most + (size_t)total * job;
                if (kind == 0) for (int32_t tile = 0; tile < total; tile++) smallest[tile] = 1e9f;
                for (int32_t tile = 0; tile < total; tile++) direct_walk[tile] = NEVER;
                Addition *additions = 0; int32_t addition_count = 0, addition_room = 0, *newest = malloc(4 * (size_t)total); memset(newest, 255, 4 * (size_t)total);
                char name[1100]; FILE *found = 0; if (output) { snprintf(name, sizeof name, "%s.%d.%d", output, kind, job); found = fopen(name, "wb"); if (!found) stop("could not write", name); }
                for (int run = 0; run < runs; run++) {
                    if (run / 2 % kind_count != kind || (run / 2 / kind_count * 2 + run % 2) % jobs != job) continue;
                    const int32_t place = places[run / 2], first = access_offsets[place], direction = run % 2;
                    if (scan(direction, access_offsets[place + 1] - first, access_stations + first, access_seconds + first, 1) < 0) stop("scan", "");
                    if (evaluate_walks(total, 0, 0, direct_walk, minutes)) stop("evaluate_walks", "");
                    int32_t head = 0, waits = total;
                    for (int32_t tile = 0; tile < total; tile++) {
                        int sum = 0; for (int hour = 0; hour < HOURS; hour++) { const int value = minutes[HOURS * (size_t)tile + hour]; sum += value < 1440 ? value : 1440; }
                        time[tile] = sum / (float)HOURS - snap[tile] / (float)WALK_CM_PER_MINUTE;      // from the tile's node on the network
                        spread[tile] = sum < 1440 * HOURS ? time[tile] : 1e9f; source[tile] = queue[tile] = tile; waiting[tile] = 1;
                    }
                    while (waits) {
                        const int32_t tile = queue[head]; head = head + 1 == total ? 0 : head + 1; waits--; waiting[tile] = 0;
                        for (int way = 0; way < WAYS; way++) {
                            const uint32_t other = ways[2 * (WAYS * (size_t)tile + way)]; if (other == UINT32_MAX) break;
                            const float reached = spread[tile] + ways[2 * (WAYS * (size_t)tile + way) + 1] / (float)WALK_CM_PER_MINUTE;
                            if (reached + 0.01f < spread[other]) { spread[other] = reached; source[other] = source[tile]; if (!waiting[other]) { waiting[other] = 1; int32_t end = head + waits; queue[end >= total ? end - total : end] = (int32_t)other; waits++; } }
                        }
                    }
                    for (int32_t tile = 0; tile < total; tile++) {
                        const float over = time[tile] - spread[tile]; if (over < smallest[tile]) smallest[tile] = over; if (over > largest[tile]) largest[tile] = over;
                        for (int limit = 0; limit < LIMIT_COUNT; limit++) if (over >= LIMITS[limit]) shares[LIMIT_COUNT * (size_t)(jobs * kind + job) + limit] += people[tile];
                        if (!found || over < least) continue;
                        // Its own list with what earlier places added, then the source's stops one by one, always the one that helps most.
                        int32_t stations[LONGEST], seconds[LONGEST], offered[LONGEST], offered_seconds[LONGEST]; int have = 0, offers = 0;
                        for (int32_t own = access_offsets[tile]; own < access_offsets[tile + 1]; own++) { stations[have] = access_stations[own]; seconds[have++] = access_seconds[own]; }
                        for (int32_t at = newest[tile]; at >= 0; at = additions[at].before) if (have < LONGEST) { stations[have] = additions[at].station; seconds[have++] = additions[at].seconds; }
                        const float target = spread[tile] + snap[tile] / (float)WALK_CM_PER_MINUTE; float now = day_mean(direction, have, stations, seconds); if (now - target < least) continue;
                        const int32_t from = source[tile], way = (int32_t)ceilf(60 * (spread[tile] - time[from] + (snap[tile] - (float)snap[from]) / WALK_CM_PER_MINUTE));      // to there, instead of its own way to the network
                        for (int32_t entry = access_offsets[from]; entry < access_offsets[from + 1]; entry++) {
                            int listed = 0; for (int own = 0; own < have; own++) listed |= stations[own] == access_stations[entry];
                            if (!listed && offers < LONGEST) { offered[offers] = access_stations[entry]; offered_seconds[offers++] = access_seconds[entry] + way > 0 ? access_seconds[entry] + way : 0; }
                        }
                        while (now - target > ENOUGH && have < LONGEST) {
                            int chosen = -1; float quickest = now - GAIN;
                            for (int offer = 0; offer < offers; offer++) { if (offered[offer] < 0) continue; stations[have] = offered[offer]; seconds[have] = offered_seconds[offer]; const float mean = day_mean(direction, have + 1, stations, seconds); if (mean <= quickest) { quickest = mean; chosen = offer; } }
                            if (chosen < 0) break;
                            stations[have] = offered[chosen]; seconds[have++] = offered_seconds[chosen]; now = quickest; offered[chosen] = -1;
                            if (addition_count == addition_room) { addition_room = addition_room ? 2 * addition_room : 1 << 16; additions = realloc(additions, sizeof(Addition) * (size_t)addition_room); }
                            additions[addition_count] = (Addition){ stations[have - 1], seconds[have - 1], newest[tile] }; newest[tile] = addition_count++;
                            const uint32_t record[2] = { (uint32_t)tile, (uint32_t)stations[have - 1] }; fwrite(record, 8, 1, found);
                        }
                    }
                }
                if (found) fclose(found);
                _exit(0);
            }
            int failed = 0, status; while (wait(&status) > 0) failed |= status; _exit(failed != 0);
        }
        int status; wait(&status); if (status) stop("a part failed", "");
    }
    for (int job = 1; job < jobs; job++) for (int32_t tile = 0; tile < total; tile++) { if (best[(size_t)total * job + tile] < best[tile]) best[tile] = best[(size_t)total * job + tile]; if (most[(size_t)total * job + tile] > most[tile]) most[tile] = most[(size_t)total * job + tile]; }
    printf("%d places, both directions, %.1f million residents. Too slow against another tile plus the way there, mean of the day:\n", place_count, residents / 1e6);
    for (int limit = 0; limit < LIMIT_COUNT; limit++) {
        double any = 0, every = 0, share = 0; for (int32_t tile = 0; tile < total; tile++) { if (most[tile] >= LIMITS[limit]) any += people[tile]; if (best[tile] >= LIMITS[limit]) every += people[tile]; } for (int part = 0; part < jobs * kind_count; part++) share += shares[LIMIT_COUNT * (size_t)part + limit];
        printf("  %2d min or more: for an average place %7.0f residents, for at least one place %8.0f, for every place %7.0f\n", LIMITS[limit], share / runs, any, every);
    }
    if (output) {                                                   // one list, every pair once
        uint64_t *pairs = 0; size_t have = 0; char name[1100];
        for (int part = 0; part < kind_count * jobs; part++) {
            snprintf(name, sizeof name, "%s.%d.%d", output, part / jobs, part % jobs); FILE *one = fopen(name, "rb"); if (!one) stop("could not read", name);
            fseek(one, 0, SEEK_END); const size_t more = (size_t)ftell(one) / 8; fseek(one, 0, SEEK_SET); pairs = realloc(pairs, 8 * (have + more) + 8);
            for (size_t at = 0; at < more; at++) { uint32_t record[2]; if (fread(record, 8, 1, one) != 1) stop("could not read", name); pairs[have++] = (uint64_t)record[0] << 32 | record[1]; }
            fclose(one); unlink(name);
        }
        qsort(pairs, have, 8, by_number); size_t once = 0; int32_t helped = 0; double people_helped = 0;
        FILE *all = fopen(output, "wb"); if (!all) stop("could not write", output);
        for (size_t at = 0; at < have; at++) if (!at || pairs[at] != pairs[at - 1]) { const uint32_t record[2] = { (uint32_t)(pairs[at] >> 32), (uint32_t)pairs[at] }; fwrite(record, 8, 1, all); once++; if (!at || pairs[at] >> 32 != pairs[at - 1] >> 32) { helped++; people_helped += people[record[0]]; } }
        fclose(all); printf("%zu stops wanted by %d tiles with %.0f residents\n", once, helped, people_helped);
    }
    return 0;
}
