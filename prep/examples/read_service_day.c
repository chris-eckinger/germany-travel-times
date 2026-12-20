/* Example: read a service day from C, two ways, and print the same checksum as prep/verify_outputs.py.

   Build:  cc -O2 -o read_service_day prep/examples/read_service_day.c
   Run:    ./read_service_day data/built/native/service-day-weekday.raw.bin data/built/native/hops-weekday.bin

   The layouts are documented in prep/README.md. Both files are little-endian; this example assumes a
   little-endian machine. */
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct { char name[24]; uint8_t element_bytes, number_kind; uint16_t unused; uint32_t element_count, offset, stored_bytes; } StreamEntry;
typedef struct { char magic[8]; uint32_t directory_end, stream_count, compression; char content[16];
                 uint32_t service_date, station_count, trip_count, hop_count, fill_date, unused[2]; } ContainerHeader;
typedef struct { int32_t departure_station, arrival_station, departure_seconds, arrival_seconds, trip_index, flags; } Hop;
typedef struct { char magic[8]; uint32_t service_date, station_count, trip_count, hop_count, record_bytes, fill_date; } HopsHeader;

static unsigned char *read_whole_file(const char *path, long *size) {
    FILE *file = fopen(path, "rb"); if (!file) { perror(path); exit(1); }
    fseek(file, 0, SEEK_END); *size = ftell(file); fseek(file, 0, SEEK_SET);
    unsigned char *bytes = malloc((size_t)*size);
    if (fread(bytes, 1, (size_t)*size, file) != (size_t)*size) { perror(path); exit(1); }
    fclose(file); return bytes;
}

static const void *find_stream(const unsigned char *file, const char *name, uint32_t *count) {
    const ContainerHeader *header = (const ContainerHeader *)file;
    const StreamEntry *entries = (const StreamEntry *)(file + 64);
    for (uint32_t index = 0; index < header->stream_count; index++)
        if (strcmp(entries[index].name, name) == 0) { *count = entries[index].element_count; return file + entries[index].offset; }
    fprintf(stderr, "stream %s is missing\n", name); exit(1);
}

int main(int argument_count, char **arguments) {
    if (argument_count != 3) { fprintf(stderr, "usage: read_service_day <service-day-KIND.raw.bin> <hops-KIND.bin>\n"); return 1; }
    long size;
    const unsigned char *file = read_whole_file(arguments[1], &size);
    const ContainerHeader *header = (const ContainerHeader *)file;
    if (memcmp(header->magic, "GTTDATA1", 8) != 0 || header->compression != 0) { fprintf(stderr, "not a raw container\n"); return 1; }
    uint32_t trips, hops, count;
    const int32_t *trip_first_station = find_stream(file, "trip_first_station", &trips);
    const int32_t *trip_start_time = find_stream(file, "trip_start_time", &count);
    const uint16_t *trip_hops = find_stream(file, "trip_hops", &count);
    const int32_t *hop_arrival_station = find_stream(file, "hop_arrival_station", &hops);
    const uint16_t *hop_ride = find_stream(file, "hop_ride", &count);
    const uint16_t *hop_dwell = find_stream(file, "hop_dwell", &count);
    const uint8_t *hop_flags = find_stream(file, "hop_flags", &count);
    uint32_t mismatches, long_rides, long_dwells;
    const int32_t *mismatch_hop = find_stream(file, "mismatch_hop", &mismatches);
    const int32_t *mismatch_station = find_stream(file, "mismatch_station", &count);
    const int32_t *long_ride_hop = find_stream(file, "long_ride_hop", &long_rides);
    const int32_t *long_ride_seconds = find_stream(file, "long_ride_seconds", &count);
    const int32_t *long_dwell_hop = find_stream(file, "long_dwell_hop", &long_dwells);
    const int32_t *long_dwell_seconds = find_stream(file, "long_dwell_seconds", &count);

    Hop *table = malloc(sizeof(Hop) * hops);
    uint32_t hop = 0, next_mismatch = 0, next_long_ride = 0, next_long_dwell = 0;
    for (uint32_t trip = 0; trip < trips; trip++) {
        int32_t station = trip_first_station[trip], clock = trip_start_time[trip];
        for (uint32_t position = 0; position < trip_hops[trip]; position++, hop++) {
            int32_t ride = hop_ride[hop], dwell = hop_dwell[hop];
            if (next_long_ride < long_rides && (uint32_t)long_ride_hop[next_long_ride] == hop) ride = long_ride_seconds[next_long_ride++];
            if (next_long_dwell < long_dwells && (uint32_t)long_dwell_hop[next_long_dwell] == hop) dwell = long_dwell_seconds[next_long_dwell++];
            if (next_mismatch < mismatches && (uint32_t)mismatch_hop[next_mismatch] == hop) station = mismatch_station[next_mismatch++];
            clock += dwell;                                   /* the dwell of a trip's first hop is 0 */
            table[hop] = (Hop){ station, hop_arrival_station[hop], clock, clock + ride, (int32_t)trip, hop_flags[hop] };
            clock += ride; station = hop_arrival_station[hop];
        }
    }
    uint32_t checksum = 0;
    for (uint32_t index = 0; index < hops; index++)
        checksum += (uint32_t)table[index].departure_station + (uint32_t)table[index].arrival_station
                  + (uint32_t)table[index].departure_seconds + (uint32_t)table[index].arrival_seconds;
    printf("streams: date %u, %u stations, %u trips, %u hops, checksum %u\n", header->service_date, header->station_count, trips, hops, checksum);

    const unsigned char *hops_file = read_whole_file(arguments[2], &size);
    const HopsHeader *hops_header = (const HopsHeader *)hops_file;
    const Hop *records = (const Hop *)(hops_file + 32);
    if (memcmp(hops_header->magic, "GTTHOPS1", 8) != 0 || hops_header->record_bytes != sizeof(Hop)) { fprintf(stderr, "not a hops file\n"); return 1; }
    int same = hops_header->hop_count == hops && memcmp(records, table, sizeof(Hop) * hops) == 0;
    printf("hops file: date %u, %u trips, %u hops, %s the table unpacked from the streams\n", hops_header->service_date,
           hops_header->trip_count, hops_header->hop_count, same ? "identical to" : "DIFFERENT FROM");
    return same ? 0 : 1;
}
