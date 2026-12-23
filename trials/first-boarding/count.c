// How often the first boarding is not free in today's engine, and what that changes on the map.
//   count <dump folder> <kind before> <kind> <kind after> <places file> <every n-th tile> <processes>
//   built with the engine of make_engine.py ... measure:  clang -O3 -w -DENGINE='"engine_measure.c"' -I../../prototype/always-on -o count count.c -lm
#include ENGINE
#include "host.h"
#include <sys/wait.h>
#include <unistd.h>
#include <math.h>
static int colour(double minutes) { static const int border[] = { 15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440 }; int step = 0; while (step < 15 && minutes > border[step]) step++; return minutes >= 1440 ? 15 : step; }
static void tiles(size_t count, const int32_t *first, const int32_t *at, const int32_t *walk, const int32_t *direct, uint16_t *out, int apart, int complete) { read_apart = apart; read_free = complete; evaluate_tiles((int32_t)count, first, at, walk, direct, 0, out); }
int main(int argc, char **argv) {
    if (argc != 8) return 2; load_base(argv[1]); int32_t table[3]; char text[600];
    for (int day = 0; day < 3; day++) { int same = 0; while (strcmp(argv[2 + same], argv[2 + day])) same++; if (same < day) { table[day] = table[same]; continue; } snprintf(text, 600, "%s/%s", argv[1], argv[2 + day]); Day x = load_day(text); table[day] = load_table_(&x, 0, CLOCK_LIMIT); }
    if (choose_days(table[0], table[1], table[2])) return 1;
    const int every = atoi(argv[6]), processes = atoi(argv[7]); size_t count = 0, entries = 0; int32_t *sample = malloc(4 * NT);
    for (size_t tile = 0; tile < NT; tile += (size_t)every) if (TO[tile] < TO[tile + 1]) { sample[count++] = (int32_t)tile; entries += TO[tile + 1] - TO[tile]; }
    int32_t *first = malloc(4 * (count + 1)), *at = malloc(4 * entries), *walk = malloc(4 * entries), *direct = malloc(4 * count), filled = 0; first[0] = 0;
    for (size_t index = 0; index < count; index++) { for (uint32_t entry = TO[sample[index]]; entry < TO[sample[index] + 1]; entry++) { at[filled] = TS[entry]; walk[filled++] = TW[entry]; } first[index + 1] = filled; direct[index] = NEVER; }
    char names[100][40]; double north[100], east[100]; int places = 0; FILE *file = fopen(argv[5], "r"); while (fscanf(file, "%39s %lf %lf", names[places], &north[places], &east[places]) == 3) places++; fclose(file);
    for (int process = 0; process < processes; process++) if (!fork()) {
        uint16_t *today = malloc(48 * count), *truth = malloc(48 * count), *cheap = malloc(48 * count);
        for (int job = process; job < 2 * places; job += processes) {
            const int place = job / 2, direction = job % 2; size_t home = 0; double least = 1e18; const double narrower = cos(north[place] * M_PI / 180);
            for (size_t tile = 0; tile < NT; tile++) { const double y = TLA[tile] / 1e7 - north[place], x = (TLO[tile] / 1e7 - east[place]) * narrower; if (x * x + y * y < least) { least = x * x + y * y; home = tile; } }
            int32_t access[4096], seconds[4096], near = 0; for (uint32_t entry = TO[home]; entry < TO[home + 1]; entry++) { access[near] = TS[entry]; seconds[near++] = TW[entry]; }
            if (scan(direction, near, access, seconds, 1) < 0) { fprintf(stderr, "scan\n"); _exit(1); }
            tiles(count, first, at, walk, direct, today, 0, 0); tiles(count, first, at, walk, direct, truth, 0, 1); tiles(count, first, at, walk, direct, cheap, 1, 0);
            long reached = 0, differ = 0, slower = 0, hour_colour = 0, day_differ = 0, day_colour = 0, wrong = 0, off = 0, more5 = 0, days = 0; double sum = 0, day_worst = 0; int worst = 0, worst_hour = 0; size_t worst_tile = 0, day_tile = 0;
            for (size_t tile = 0; tile < count; tile++) {
                int all_today = 0, all_truth = 0, any = 0;
                for (int hour = 0; hour < 24; hour++) {
                    const int a = today[24 * tile + hour], b = truth[24 * tile + hour], c = cheap[24 * tile + hour]; all_today += a; all_truth += b; wrong += b != c; if (abs(b - c) > off) off = abs(b - c); if (b >= 1440) { slower += a < b; continue; }
                    reached++; any = 1; if (a == b) continue; differ++; slower += a < b; sum += a - b; more5 += a - b >= 5; hour_colour += colour(a) != colour(b); if (a - b > worst) { worst = a - b; worst_tile = tile; worst_hour = hour; }
                }
                days += any; day_differ += all_today != all_truth; day_colour += colour(all_today / 24.) != colour(all_truth / 24.); if ((all_today - all_truth) / 24. > day_worst) { day_worst = (all_today - all_truth) / 24.; day_tile = tile; }
            }
            printf("%s %s %ld %ld %ld %ld %.0f %d %.4f,%.4f@%d %ld %ld %ld %.2f %.4f,%.4f %ld %ld:%ld %d %d\n", names[place], direction ? "from" : "to", reached, differ, more5, hour_colour, sum, worst, TLA[sample[worst_tile]] / 1e7, TLO[sample[worst_tile]] / 1e7, worst_hour, days, day_differ, day_colour, day_worst, TLA[sample[day_tile]] / 1e7, TLO[sample[day_tile]] / 1e7, slower, wrong, off, last_profile_pairs, apart_pairs()); fflush(stdout);
        }
        _exit(0);
    }
    int status, failed = 0; while (wait(&status) > 0) failed |= status; return failed != 0;
}
