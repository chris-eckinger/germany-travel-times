// From engine/list_file_encoder.h, with other settings. What only the encoder needs: how to round. A value may be coarse where that changes no colour and must be close near a
// border between two colour steps; the mean over each daypart is held much closer than the single hours.
#include <math.h>
#include <string.h>
static const float BORDERS[14] = { 15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080 };
static const int DAYPART[HOURS] = { 3, 3, 3, 3, 3, 3, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3 }, DAYPART_HOURS[4] = { 4, 6, 4, 10 };
static struct { float price_tiles, price_stations, far, near, dayparts, largest; double (*collect)[HOURS][HOURS]; } rounding = { 0.8f, 0.3f, 0.6f, 2, 4, 9, 0 };
static float bits_of[4097], border_scale[14];
INLINE float price(const Model *model, int value) { int one = (model->quick + model->slow) >> 5; one = one < 16 ? 16 : one > 4080 ? 4080 : one; return bits_of[value ? one : 4096 - one]; }
static float price_of(const Layer *layer, int activity, const int *quantity) {
    int last = -1, sum = 0, before = 1; float bits = 0;
    for (int i = 0; i < HOURS; i++) if (quantity[i]) last = i;
    for (int i = 0; i < HOURS; i++) {
        const int near = sum > 4 ? 4 : sum;
        if (before) { bits += price(&layer->more[i][activity][near], last >= i); if (last < i) break; }
        const int size = abs(quantity[i]); bits += price(&layer->is_zero[i][activity][near], size != 0);
        if (size) { bits += 1; for (int step = 0; step < UNARY; step++) { bits += price(&layer->larger[i][activity][near][step], size - 1 > step); if (size - 1 <= step) break; } }
        before = size; sum += size;
    }
    return bits;
}
static float harm_of(const float *error, const float *weight, float dayparts) {
    float harm = 0, sums[4] = { 0 };
    for (int h = 0; h < HOURS; h++) { harm += weight[h] * error[h] * error[h]; sums[DAYPART[h]] += error[h]; }
    for (int d = 0; d < 4; d++) harm += dayparts * sums[d] * sums[d] / DAYPART_HOURS[d];
    return harm;
}
static void choose_quantities(const Layer *layer, int activity, const float *want, int *quantity, const float *exact, int is_station) {
    float error[HOURS], weight[HOURS]; const float step = layer->step, a_bit = is_station ? rounding.price_stations : rounding.price_tiles;
    if (rounding.collect) for (int i = 0; i < HOURS; i++) for (int j = 0; j < HOURS; j++) rounding.collect[is_station][i][j] += want[i] * want[j];
    if (!bits_of[1]) { for (int i = 1; i <= 4096; i++) bits_of[i] = -log2f(i / 4096.0f); for (int i = 0; i < 14; i++) border_scale[i] = scale_of(BORDERS[i]); }
    for (int h = 0; h < HOURS; h++) { weight[h] = 1; error[h] = want[h];
        if (exact) { const float scale = scale_of(exact[h]); float distance = 9; for (int b = 0; b < 14; b++) distance = fminf(distance, fabsf(scale - border_scale[b])); weight[h] = rounding.far + rounding.near * expf(-distance * distance / 0.72f); } }
    for (int i = 0; i < HOURS; i++) { float share = 0; for (int h = 0; h < HOURS; h++) share += layer->course[i][h] * want[h]; quantity[i] = (int)floorf(share / step + 0.5f); for (int h = 0; h < HOURS; h++) error[h] -= layer->course[i][h] * quantity[i] * step; }
    const float dayparts = rounding.dayparts; float cost = harm_of(error, weight, dayparts) + a_bit * price_of(layer, activity, quantity);
    for (int pass = 0; pass < 2; pass++) { int changed = 0;
        for (int i = HOURS - 1; i >= 0; i--) if (quantity[i]) { const int before = quantity[i], down = before > 0 ? 1 : -1; float trial[HOURS]; for (int h = 0; h < HOURS; h++) trial[h] = error[h] + layer->course[i][h] * down * step;
            quantity[i] = before - down; const float now = harm_of(trial, weight, dayparts) + a_bit * price_of(layer, activity, quantity);
            if (now < cost) { cost = now; memcpy(error, trial, sizeof error); changed = 1; i++; } else quantity[i] = before; }
        if (!changed) break; }
    if (exact) for (int round = 0; round < 12; round++) {          // no single hour far off
        float largest = 0; for (int h = 0; h < HOURS; h++) largest = fmaxf(largest, fabsf(error[h]));
        if (largest <= rounding.largest) break;
        int best = -1, best_sign = 0; float best_left = 1e30f; const float now = harm_of(error, weight, 0);
        for (int i = 0; i < HOURS; i++) for (int sign = -1; sign <= 1; sign += 2) { float left = 0; for (int h = 0; h < HOURS; h++) { const float e = fabsf(error[h] - layer->course[i][h] * sign * step), over = e - rounding.largest * 0.9f; left += e * e * 0.05f + (over > 0 ? over * over * 20 : 0); } if (left < best_left) { best_left = left; best = i; best_sign = sign; } }
        (void)now; quantity[best] += best_sign; for (int h = 0; h < HOURS; h++) error[h] -= layer->course[best][h] * best_sign * step;
    }
}
