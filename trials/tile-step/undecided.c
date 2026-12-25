// Would bounds per group of tiles save work? Upper limit of what they could: how many tile-hours lie in groups whose tiles' true values are
// all within one step of 5 or 15 minutes (5 below two hours, 15 above). Real bounds are wider, so they settle fewer. Options as engine/list_results.c.
#include <stdint.h>
#include <stdio.h>
static void hook(int32_t direction, int32_t place, int32_t tiles, const uint16_t *minutes);
#define fwrite(a,b,c,d) (hook(direction, place, tile_count, minutes), (size_t)24 * (size_t)tile_count)
#include "../../engine/list_results.c"
#undef fwrite
static int step_of(int minutes) { return minutes < 120 ? minutes / 5 : 24 + (minutes - 120) / 15; }
static void hook(int32_t direction, int32_t place, int32_t tiles, const uint16_t *minutes) {
    printf("%-4s %d:", direction ? "from" : "to", place);
    for (int group = 7; group <= 49; group *= 7) {
        long settled = 0, all = 0, groups_settled = 0, groups = 0;
        for (int32_t first = 0; first + group <= tiles; first += group) {
            int whole = 1;
            for (int hour = 0; hour < 24; hour++) {
                int same = 1; for (int32_t tile = first; tile < first + group; tile++) if (step_of(minutes[tile * 24 + hour]) != step_of(minutes[first * 24 + hour])) { same = 0; break; }
                settled += same; all++; whole &= same;
            }
            groups_settled += whole; groups++;
        }
        printf("  groups of %d: %.1f%% of group-hours in one step, %.1f%% of groups in all 24 hours;", group, 100.0 * settled / all, 100.0 * groups_settled / groups);
    }
    printf("\n");
}
