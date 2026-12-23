// Ready-made lists of the joined page, step 2: exact sums over the places of every list, one view per call.
//   list_sums <folder of dump.mjs> <folder of list_inputs.mjs> <target> <kind before> <kind> <kind after> <from|to> <processes> [lists, e.g. 0,2]
// Every place is calculated once and added to every list it stands in. The processes share the timetables and the sums.
// The rows are the tiles in the order of order.u4 (region, class, H3 id), then every station that stands for itself (0 seconds from it): stations.u4.
//   sums-<list>.u4    24 whole numbers per row: sum over the places of weight x minutes (1440: no connection within 24 hours)
//   gaps-<place>.u4   tiles (positions in the order) with hours without a connection, each with its hours as bits
// Built with today's engine:  clang -O3 -march=native -w -I../always-on -o list_sums list_sums.c
#include "../../engine/engine.c"
#include "host.h"
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>
#define BLOCK 32768
static void *shared(size_t bytes) { void *at = mmap(0, bytes, PROT_READ | PROT_WRITE, MAP_SHARED | MAP_ANONYMOUS, -1, 0); if (at == MAP_FAILED) { perror("memory"); exit(1); } return at; }
static void put(const char *folder, const char *name, int number, const void *data, size_t bytes) { char path[700]; if (number < 0) snprintf(path, 700, "%s/%s", folder, name); else snprintf(path, 700, "%s/%s-%d.u4", folder, name, number); FILE *file = fopen(path, "wb"); if (!file || fwrite(data, 1, bytes, file) != bytes || fclose(file)) { perror(path); exit(1); } }
typedef struct { int count, place[256], weight[256]; } List;
int main(int argc, char **argv) {
    if (argc < 9) return 2;
    const char *inputs = argv[2], *target = argv[3]; const int direction = !strcmp(argv[7], "from"), processes = atoi(argv[8]); const double began = now(); char text[700];
    load_base(argv[1]); int32_t table[3];
    for (int day = 0; day < 3; day++) { int same = 0; while (strcmp(argv[4 + same], argv[4 + day])) same++; if (same < day) { table[day] = table[same]; continue; } snprintf(text, 700, "%s/%s", argv[1], argv[4 + day]); Day one = load_day(text); table[day] = load_table_(&one, 0, CLOCK_LIMIT); }
    if (choose_days(table[0], table[1], table[2])) return 1;
    // The walks between tiles and stations: with the D-Ticket, tiles abroad have more of them.
    snprintf(text, 700, "%s/%s", inputs, strstr(argv[5], "-ticket") ? "deutschlandticket" : "all"); size_t offsetCount; TO = rd(text, "access_offsets.u4", &offsetCount, 4); TS = rd(text, "access_stations.i4", 0, 4); const int32_t *seconds_of = rd(text, "access_seconds.i4", 0, 4); if (offsetCount != NT + 1) { fprintf(stderr, "the walks belong to other tiles\n"); return 1; }
    size_t ordered; const uint32_t *order = rd(inputs, "order.u4", &ordered, 4); if (ordered != NT) { fprintf(stderr, "order.u4 belongs to other tiles\n"); return 1; }
    const int32_t *canonical = rd(argv[1], "canonical.i4", 0, 4);
    // rows: tiles in their order, then stations
    size_t stations = 0, entries = TO[NT]; for (int32_t station = 0; station < NS; station++) stations += canonical[station] == station;
    const size_t rows = NT + stations; int32_t *first = malloc(4 * (rows + 1)), *at = malloc(4 * (entries + stations)), *walk = malloc(4 * (entries + stations)), *rowOf = malloc(4 * NT); uint32_t *named = malloc(4 * stations); size_t filled = 0, row = 0;
    for (; row < NT; row++) { const uint32_t tile = order[row]; rowOf[tile] = (int32_t)row; first[row] = (int32_t)filled; for (uint32_t entry = TO[tile]; entry < TO[tile + 1]; entry++) { at[filled] = TS[entry]; walk[filled++] = seconds_of[entry]; } }
    for (int32_t station = 0; station < NS; station++) if (canonical[station] == station) { named[row - NT] = (uint32_t)station; first[row++] = (int32_t)filled; at[filled] = station; walk[filled++] = 0; }
    first[rows] = (int32_t)filled; put(target, "stations.u4", -1, named, 4 * stations);
    int places = 0, listCount = 0; static uint32_t homes[4096]; static List lists[64]; long unused;
    snprintf(text, 700, "%s/places.txt", inputs); FILE *file = fopen(text, "r"); while (file && fscanf(file, "%u %ld", &homes[places], &unused) == 2) places++; fclose(file);
    snprintf(text, 700, "%s/lists.txt", inputs); file = fopen(text, "r"); while (file && fscanf(file, "%d", &lists[listCount].count) == 1) { for (int one = 0; one < lists[listCount].count; one++) fscanf(file, "%d %d", &lists[listCount].place[one], &lists[listCount].weight[one]); listCount++; } fclose(file);
    static char wanted[64]; for (int list = 0; list < listCount; list++) wanted[list] = argc < 10; if (argc > 9) for (char *one = strtok(argv[9], ","); one; one = strtok(0, ",")) wanted[atoi(one)] = 1;
    static uint32_t *sums[64]; const size_t blocks = rows / BLOCK + 1; for (int list = 0; list < listCount; list++) if (wanted[list]) sums[list] = shared(96 * rows);
    char *locks = shared(64 * blocks); int *next = shared(4096); fprintf(stderr, "loaded %.1f s, %zu tiles, %zu stations\n", now() - began, NT, stations);
    const double start = now();
    for (int process = 0; process < processes; process++) if (!fork()) {
        uint16_t *minutes = malloc(48 * rows); int32_t *direct = malloc(4 * rows); uint32_t *gaps = malloc(8 * NT);
        for (int place; (place = __atomic_fetch_add(next, 1, __ATOMIC_RELAXED)) < places;) {
            int isUsed = 0; for (int list = 0; list < listCount; list++) if (wanted[list]) for (int one = 0; one < lists[list].count; one++) isUsed |= lists[list].place[one] == place;
            if (!isUsed) continue;
            const double t0 = now(); const uint32_t home = homes[place]; int32_t access[4096], seconds[4096], near = 0; for (uint32_t entry = TO[home]; entry < TO[home + 1]; entry++) { access[near] = TS[entry]; seconds[near++] = seconds_of[entry]; }
            if (scan(direction, near, access, seconds, 1) < 0) { fprintf(stderr, "the search failed\n"); _exit(1); }
            const double t1 = now(); size_t pairs; snprintf(text, 700, "walk-%d.u4", place); uint32_t *near_tiles = rd(inputs, text, &pairs, 8);
            for (size_t one = 0; one < rows; one++) direct[one] = NEVER; for (size_t one = 0; one < pairs; one++) direct[rowOf[near_tiles[2 * one]]] = (int32_t)near_tiles[2 * one + 1]; free(near_tiles);
            evaluate_tiles((int32_t)rows, first, at, walk, direct, 0, minutes);
            const double t2 = now(); size_t gapCount = 0;
            for (size_t tile = 0; tile < NT; tile++) { uint32_t hours = 0; for (int hour = 0; hour < 24; hour++) hours |= (uint32_t)(minutes[24 * tile + hour] >= 1440) << hour; if (hours) { gaps[2 * gapCount] = (uint32_t)tile; gaps[2 * gapCount++ + 1] = hours; } }
            put(target, "gaps", place, gaps, 8 * gapCount);
            for (int list = 0; list < listCount; list++) if (wanted[list]) for (int one = 0; one < lists[list].count; one++) if (lists[list].place[one] == place) {
                const uint32_t weight = (uint32_t)lists[list].weight[one];
                for (size_t turn = 0; turn < blocks; turn++) {
                    const size_t block = (turn + process * blocks / processes) % blocks, from = 24 * block * BLOCK, to = 24 * (block + 1) * BLOCK < 24 * rows ? 24 * (block + 1) * BLOCK : 24 * rows;
                    char *lock = &locks[list * blocks + block]; while (__atomic_exchange_n(lock, 1, __ATOMIC_ACQUIRE)) usleep(50);
                    uint32_t *sum = sums[list]; for (size_t one = from; one < to; one++) sum[one] += weight * minutes[one];
                    __atomic_store_n(lock, 0, __ATOMIC_RELEASE);
                }
            }
            fprintf(stderr, "place %d: search %.1f s, tiles %.1f s, adding %.1f s, %zu tiles with gaps\n", place, t1 - t0, t2 - t1, now() - t2, gapCount);
        }
        _exit(0);
    }
    int status, failed = 0; while (wait(&status) > 0) failed |= status; if (failed) return 1;
    fprintf(stderr, "calculated %.1f s\n", now() - start);
    for (int list = 0; list < listCount; list++) if (wanted[list]) put(target, "sums", list, sums[list], 96 * rows);
    fprintf(stderr, "all %.1f s\n", now() - began); return 0;
}
