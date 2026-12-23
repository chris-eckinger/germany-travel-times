// Turns running patterns into the 17 streams of a pattern file, reads them back and compares every number. Called by
// prep/patterns.py, which compresses the streams.
// Usage: pack_patterns RAW OUTPUT
//   RAW: 32-bit numbers: stations, patterns, rides, trips, then the arrays in the order below.
//   OUTPUT: the lengths of the 17 streams as 32-bit numbers, then the streams one after the other.
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "pattern_file.h"

static Patterns room_for(const uint32_t *counts) {
    Patterns all = {.station_count = counts[0], .pattern_count = counts[1], .ride_count = counts[2], .trip_count = counts[3]};
    const size_t patterns = counts[1], rides = counts[2], trips = counts[3];
    all.pattern_first_ride = malloc(4 * patterns + 4); all.pattern_first_trip = malloc(4 * patterns + 4); all.pattern_mode = malloc(patterns + 1);
    all.ride_from = malloc(4 * rides + 4); all.ride_to = malloc(4 * rides + 4); all.ride_seconds = malloc(4 * rides + 4); all.ride_rules = malloc(4 * rides + 4); all.trips = malloc(4 * trips + 4);
    return all;
}
int main(int count, char **arguments) {
    if (count != 3) { fprintf(stderr, "usage: pack_patterns RAW OUTPUT\n"); return 2; }
    FILE *file = fopen(arguments[1], "rb"); if (!file) { perror(arguments[1]); return 1; }
    fseek(file, 0, SEEK_END); const size_t bytes = (size_t)ftell(file); rewind(file);
    uint32_t *raw = malloc(bytes + 4), *at = raw + 4;
    if (fread(raw, 1, bytes, file) != bytes || bytes < 16 || bytes != 4 * (4 + 3 * (size_t)raw[1] + 2 + 4 * (size_t)raw[2] + raw[3])) { fprintf(stderr, "the raw file does not fit its counts\n"); return 1; }
    fclose(file);
    Patterns all = room_for(raw), back = room_for(raw);
    for (uint32_t pattern = 0; pattern < raw[1]; pattern++) all.pattern_mode[pattern] = (uint8_t)*at++;
#define TAKE(array, numbers) memcpy(all.array, at, 4 * (size_t)(numbers)); at += (numbers)
    TAKE(pattern_first_trip, raw[1] + 1); TAKE(pattern_first_ride, raw[1] + 1); TAKE(ride_from, raw[2]); TAKE(ride_to, raw[2]); TAKE(ride_seconds, raw[2]); TAKE(ride_rules, raw[2]); TAKE(trips, raw[3]);
    PatternStreams streams = {0}; uint8_t *first[PATTERN_STREAMS]; uint32_t *memory = malloc(pattern_memory_bytes(raw[0])), lengths[PATTERN_STREAMS];
    const size_t room = 5 * ((size_t)raw[1] + raw[2] + raw[3]) + 16;
    for (int32_t number = 0; number < PATTERN_STREAMS; number++) { first[number] = streams.streams[number].at = malloc(room); streams.streams[number].end = first[number] + room; }
    if (code_patterns(&streams, &all, memory, 0)) { fprintf(stderr, "the patterns cannot be packed\n"); return 1; }
    for (int32_t number = 0; number < PATTERN_STREAMS; number++) { streams.streams[number].end = streams.streams[number].at; lengths[number] = (uint32_t)(streams.streams[number].at - first[number]); streams.streams[number].at = first[number]; }
    if (code_patterns(&streams, &back, memory, 1)) { fprintf(stderr, "the packed patterns cannot be read\n"); return 1; }
#define SAME(array, size) if (memcmp(all.array, back.array, (size))) { fprintf(stderr, #array " differs after unpacking\n"); return 1; }
    SAME(pattern_mode, raw[1]) SAME(pattern_first_trip, 4 * (size_t)raw[1] + 4) SAME(pattern_first_ride, 4 * (size_t)raw[1] + 4) SAME(ride_from, 4 * (size_t)raw[2]) SAME(ride_to, 4 * (size_t)raw[2])
    SAME(ride_seconds, 4 * (size_t)raw[2]) SAME(ride_rules, 4 * (size_t)raw[2]) SAME(trips, 4 * (size_t)raw[3])
    file = fopen(arguments[2], "wb"); if (!file) { perror(arguments[2]); return 1; }
    int32_t written = fwrite(lengths, 4, PATTERN_STREAMS, file) == PATTERN_STREAMS;
    for (int32_t number = 0; number < PATTERN_STREAMS; number++) written &= fwrite(first[number], 1, lengths[number], file) == lengths[number];
    if (fclose(file) || !written) { perror(arguments[2]); return 1; }
    return 0;
}
