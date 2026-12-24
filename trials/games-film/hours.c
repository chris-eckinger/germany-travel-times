// Minutes for every tile and each of the 24 hours, one place after the other.
//   hours INPUTS KIND DIRECTION(0 to, 1 from) TILE,TILE,... OUTPUT      OUTPUT: uint16, places x tiles x 24
// inputs.h, export_inputs.mjs: trials/search on the branch claude/research-search
#include "engine/engine.c"
#include "engine/walks.c"
#include "inputs.h"
int main(int n, char **a) {
    (void)n; load_inputs(a[1], atoi(a[2])); const int32_t direction = atoi(a[3]); int32_t places[64]; const int count = parse_places(a[4], places, 64);
    if (begin_walks(tile_count, access_offsets[tile_count])) stop("begin_walks", "");
    for (int32_t f = 0; f < tile_count; f += 16384) if (add_walks(tile_count - f < 16384 ? tile_count - f : 16384, access_offsets + f, access_stations, access_seconds)) stop("add_walks", "");
    uint16_t *minutes = malloc(48 * (size_t)tile_count); FILE *out = fopen(a[5], "wb");
    for (int p = 0; p < count; p++) { const int32_t f = access_offsets[places[p]]; walk_straight(places[p]);
        if (scan(direction, access_offsets[places[p] + 1] - f, access_stations + f, access_seconds + f, 1) < 0) stop("scan", "");
        if (evaluate_walks(tile_count, 0, 0, direct_walk, minutes)) stop("evaluate_walks", ""); fwrite(minutes, 48, tile_count, out); }
    return fclose(out); }
