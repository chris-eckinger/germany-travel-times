// Packs running patterns into a pattern file, unpacks it again and compares every number. Called by prep/patterns.py.
// Usage: pack_patterns RAW OUTPUT        RAW: 32-bit numbers: 4 counts, 8 dates, then the arrays in the order below.
//        pack_patterns --time FILE       unpacks FILE five times and prints the shortest time
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include "pattern_file.h"

static double now(void) { struct timespec moment; clock_gettime(CLOCK_MONOTONIC, &moment); return moment.tv_sec + moment.tv_nsec * 1e-9; }
static uint8_t *read_file(const char *path, size_t *bytes) {
    FILE *file = fopen(path, "rb"); if (!file) { perror(path); exit(1); }
    fseek(file, 0, SEEK_END); *bytes = (size_t)ftell(file); rewind(file);
    uint8_t *data = malloc(*bytes + 4); if (!data || fread(data, 1, *bytes, file) != *bytes) { fprintf(stderr, "%s: cannot be read\n", path); exit(1); }
    fclose(file); return data;
}
static Patterns room_for(uint32_t stations, uint32_t patterns, uint32_t rides, uint32_t trips) {
    Patterns all = {.station_count = stations, .pattern_count = patterns, .ride_count = rides, .trip_count = trips};
    all.pattern_first_ride = malloc(4 * ((size_t)patterns + 1)); all.pattern_first_trip = malloc(4 * ((size_t)patterns + 1)); all.pattern_mode = malloc((size_t)patterns + 1);
    all.ride_from = malloc(4 * (size_t)rides + 4); all.ride_to = malloc(4 * (size_t)rides + 4); all.ride_seconds = malloc(4 * (size_t)rides + 4); all.ride_rules = malloc(4 * (size_t)rides + 4);
    all.trips = malloc(4 * (size_t)trips + 4);
    return all;
}
static __attribute__((noinline)) int32_t encode(Coder *coder, Patterns *all, uint8_t *room) { return code_patterns(coder, all, room, 0); }
static __attribute__((noinline)) int32_t decode(Coder *coder, Patterns *all, uint8_t *room) { return code_patterns(coder, all, room, 1); }
static Coder reader_of(const uint8_t *stream, const uint8_t *end) {
    Coder coder = {.high = 0xFFFFFFFFu, .in = stream, .in_end = end, .decoding = 1};
    for (int32_t byte = 0; byte < 4; byte++) coder.value = coder.value << 8 | (coder.in < end ? *coder.in++ : 0);
    return coder;
}
static Patterns unpack(const uint8_t *file, size_t bytes, double *seconds) {
    uint32_t header[16]; memcpy(header, file, PATTERN_HEADER_BYTES);
    if (bytes < PATTERN_HEADER_BYTES || header[0] != PATTERN_FILE_MAGIC || header[6] != bytes - PATTERN_HEADER_BYTES) { fprintf(stderr, "not a pattern file\n"); exit(1); }
    Patterns all = room_for(header[1], header[2], header[3], header[4]);
    uint8_t *room = malloc(pattern_model_bytes(header[1])); const double begin = now();
    Coder coder = reader_of(file + PATTERN_HEADER_BYTES, file + bytes);
    const int32_t result = decode(&coder, &all, room); *seconds = now() - begin; free(room);
    if (result || pattern_check_number(&all) != header[5]) { fprintf(stderr, "the pattern file is damaged\n"); exit(1); }
    return all;
}
int main(int count, char **arguments) {
    if (count != 3) { fprintf(stderr, "usage: pack_patterns RAW OUTPUT | --time FILE\n"); return 2; }
    size_t bytes; double seconds, least = 1e9;
    if (!strcmp(arguments[1], "--time")) {
        const uint8_t *file = read_file(arguments[2], &bytes);
        for (int run = 0; run < 5; run++) { unpack(file, bytes, &seconds); if (seconds < least) least = seconds; }
        printf("%s: unpacked in %.0f ms\n", arguments[2], least * 1000); return 0;
    }
    const uint32_t *raw = (const uint32_t *)read_file(arguments[1], &bytes), *at = raw + 12;
    Patterns all = room_for(raw[0], raw[1], raw[2], raw[3]);
    if (bytes != 4 * (12 + 3 * (size_t)raw[1] + 2 + 4 * (size_t)raw[2] + raw[3])) { fprintf(stderr, "the raw file does not fit its counts\n"); return 1; }
    for (uint32_t pattern = 0; pattern < raw[1]; pattern++) all.pattern_mode[pattern] = (uint8_t)*at++;
#define TAKE(array, numbers) memcpy(all.array, at, 4 * (size_t)(numbers)); at += (numbers)
    TAKE(pattern_first_trip, raw[1] + 1); TAKE(pattern_first_ride, raw[1] + 1); TAKE(ride_from, raw[2]); TAKE(ride_to, raw[2]); TAKE(ride_seconds, raw[2]); TAKE(ride_rules, raw[2]); TAKE(trips, raw[3]);
    const size_t most = PATTERN_HEADER_BYTES + 1024 + 24 * (size_t)raw[2] + 16 * (size_t)raw[3]; uint8_t *file = calloc(1, most), *room = malloc(pattern_model_bytes(raw[0]));
    Coder coder = {.high = 0xFFFFFFFFu, .out = file + PATTERN_HEADER_BYTES, .out_end = file + most - 4};
    if (encode(&coder, &all, room)) { fprintf(stderr, "the patterns cannot be packed\n"); return 1; }
    for (int32_t byte = 0; byte < 4; byte++) { *coder.out++ = (uint8_t)(coder.high >> 24); coder.high = coder.high << 8 | 255; }
    bytes = (size_t)(coder.out - file);
    uint32_t header[16] = {PATTERN_FILE_MAGIC, raw[0], raw[1], raw[2], raw[3], pattern_check_number(&all), (uint32_t)(bytes - PATTERN_HEADER_BYTES), 0};
    memcpy(header + 8, raw + 4, 32); memcpy(file, header, PATTERN_HEADER_BYTES);
    const Patterns back = unpack(file, bytes, &seconds);
#define SAME(array, size) if (memcmp(all.array, back.array, (size))) { fprintf(stderr, #array " differs after unpacking\n"); return 1; }
    SAME(pattern_mode, raw[1]) SAME(pattern_first_trip, 4 * ((size_t)raw[1] + 1)) SAME(pattern_first_ride, 4 * ((size_t)raw[1] + 1)) SAME(ride_from, 4 * (size_t)raw[2]) SAME(ride_to, 4 * (size_t)raw[2])
    SAME(ride_seconds, 4 * (size_t)raw[2]) SAME(ride_rules, 4 * (size_t)raw[2]) SAME(trips, 4 * (size_t)raw[3])
    FILE *out = fopen(arguments[2], "wb"); if (!out || fwrite(file, 1, bytes, out) != bytes || fclose(out)) { perror(arguments[2]); return 1; }
    return 0;
}
