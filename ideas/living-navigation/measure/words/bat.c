// Needs eng2.c: engine/engine.c of b27e2551 with one test before board() in scan_hops, described in ideas/living-navigation.md, section 33.
// Door-to-door travel times between the tiles of one area, natively, on the real data files.
// Every chosen tile is used as the place once: one scan with the tile's access list, then the 24 hourly values from (or to)
// every tile of the area. Used for the comparison with the old Frankfurt map (TECHNICAL-NOTES 8, step 1, checks 4 and 5).
//
// Usage: tile_matrix --footpaths FILE [--stations FILE] --yesterday FILE --today FILE --tomorrow FILE --tiles FILE --out PREFIX
//                    [--direction to|from] [--first N] [--step N] [--end N] [--detour-factor 1.33] [--direct-walk FILE]
//                    [--no-footpath-extension]
//   The files are uncompressed containers (prep/README.md, walking/README.md): footpaths, three service days, one tiles part.
//   Places are the tiles first, first + step, ... below end (default: all tiles).
//   The direct walk between two tiles is the straight line x detour factor at 4.8 km/h, rounded up to seconds, or, with
//   --direct-walk, read from a file of tiles x tiles 32-bit seconds (0x3fffffff = no direct walk).
// Written, per place in the order of the run, tiles x 24 values of 16 bits (minutes; 1440 = no usable connection):
//   PREFIX.exact.bin      the exact rule: mean of the 12 five-minute moments of the hour, each capped at 24 hours
//   PREFIX.shortcut.bin   the shortcut: smallest of (walking minutes + the station's hourly value)
// and, for the direction "to" only, three more that take the travel time at every minute of the day (exact rule per minute):
//   PREFIX.every_minute.bin    mean of the 60 minutes of the hour, each capped at 24 hours
//   PREFIX.cut_at_90.bin       mean of the 60 minutes of the hour, each capped at 90 minutes
//   PREFIX.old_statistic.bin   as the old Frankfurt map: per 15-minute window the median, more than 90 minutes counting as
//                              no connection; a window without connection counts 90; the hour is the mean of its 4 windows
//   PREFIX.places.txt     the tile numbers of the places, one per line
#include "eng2.c"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

static double now_seconds(void) { struct timespec moment; clock_gettime(CLOCK_MONOTONIC, &moment); return moment.tv_sec + moment.tv_nsec * 1e-9; }
static void stop(const char *message, const char *detail) { fprintf(stderr, "%s %s\n", message, detail); exit(1); }

// An uncompressed container, read whole. Streams are found by name.
typedef struct { uint8_t *bytes; size_t size; const char *path; } Container;
static Container read_container(const char *path) {
    FILE *file = fopen(path, "rb"); if (!file) { perror(path); exit(1); }
    fseek(file, 0, SEEK_END); size_t size = (size_t)ftell(file); fseek(file, 0, SEEK_SET);
    uint8_t *bytes = malloc(size ? size : 1);
    if (!bytes || fread(bytes, 1, size, file) != size) stop("could not read", path);
    fclose(file);
    if (size < 64 || memcmp(bytes, "GTTDATA1", 8) != 0) stop("not a container:", path);
    uint32_t compression; memcpy(&compression, bytes + 16, 4);
    if (compression != 0) stop("the container is compressed; use the .raw.bin file:", path);
    Container container = { bytes, size, path };
    return container;
}
static const void *stream(const Container *container, const char *name, int element_bytes, int32_t *count) {
    uint32_t streams; memcpy(&streams, container->bytes + 12, 4);
    for (uint32_t entry = 0; entry < streams; entry++) {
        const uint8_t *at = container->bytes + 64 + 40 * (size_t)entry; uint32_t elements, offset;
        if (strncmp((const char *)at, name, 24) != 0) continue;
        memcpy(&elements, at + 28, 4); memcpy(&offset, at + 32, 4);
        if (at[24] != element_bytes || (size_t)offset + (size_t)elements * element_bytes > container->size) stop("unexpected layout of a stream in", container->path);
        *count = (int32_t)elements; return container->bytes + offset;
    }
    fprintf(stderr, "stream %s is missing in %s\n", name, container->path); exit(1);
}

// A stream that files from before the change times do not have: 0 then.
static const void *stream_if_there(const Container *container, const char *name, int element_bytes, int32_t *count) {
    uint32_t streams; memcpy(&streams, container->bytes + 12, 4); *count = 0;
    for (uint32_t entry = 0; entry < streams; entry++) if (strncmp((const char *)container->bytes + 64 + 40 * (size_t)entry, name, 24) == 0) return stream(container, name, element_bytes, count);
    return 0;
}
// The change times lie in the stations file. Without the option --stations every change takes 2 minutes.
static void read_change_times(const char *path) {
    if (!path) return;
    Container stations = read_container(path); int32_t count, numbers;
    const uint8_t *station_rows = stream(&stations, "change_row", 1, &count); const int32_t *rows = stream(&stations, "change_rows", 4, &numbers);
    if (count != station_count || set_change_times(station_rows, numbers / 4, rows) != 0) stop("the change times could not be set from", path);
    free(stations.bytes);
}

// Loads the hops of one service day that leave from earliest_departure on and before departure_limit.
static int32_t load_day(const char *path, int32_t earliest_departure, int32_t departure_limit) {
    Container day = read_container(path); int32_t trips, hops, count, mismatches, long_rides, long_dwells;
    const int32_t *trip_first_station = stream(&day, "trip_first_station", 4, &trips), *trip_start_time = stream(&day, "trip_start_time", 4, &count);
    const uint16_t *trip_hops = stream(&day, "trip_hops", 2, &count); const uint8_t *trip_modes = stream_if_there(&day, "trip_mode", 1, &count);
    const int32_t *hop_arrival_station = stream(&day, "hop_arrival_station", 4, &hops);
    const uint16_t *hop_ride = stream(&day, "hop_ride", 2, &count), *hop_dwell = stream(&day, "hop_dwell", 2, &count);
    const uint8_t *hop_flags = stream(&day, "hop_flags", 1, &count);
    const int32_t *mismatch_hop = stream(&day, "mismatch_hop", 4, &mismatches), *mismatch_station = stream(&day, "mismatch_station", 4, &mismatches);
    const int32_t *long_ride_hop = stream(&day, "long_ride_hop", 4, &long_rides), *long_ride_seconds = stream(&day, "long_ride_seconds", 4, &long_rides);
    const int32_t *long_dwell_hop = stream(&day, "long_dwell_hop", 4, &long_dwells), *long_dwell_seconds = stream(&day, "long_dwell_seconds", 4, &long_dwells);
    int32_t table = begin_table(trips, hops);
    if (table < 0) stop("begin_table failed for", path);
    int32_t kept = finish_table(table, trip_first_station, trip_start_time, trip_hops, trip_modes, hop_arrival_station, hop_ride, hop_dwell, hop_flags,
                                mismatches, mismatch_hop, mismatch_station, long_rides, long_ride_hop, long_ride_seconds, long_dwells, long_dwell_hop, long_dwell_seconds,
                                earliest_departure, departure_limit);
    if (kept < 0) { fprintf(stderr, "finish_table failed for %s: %d\n", path, kept); exit(1); }
    printf("table %d: %s, %d trips, %d of %d hops kept, %d long rides, %d long dwells\n", table, path, trips, kept, hops, long_rides, long_dwells);
    free(day.bytes);
    return table;
}

static double straight_metres(double latitude_a, double longitude_a, double latitude_b, double longitude_b) {
    const double radians = M_PI / 180, earth_radius = 6371008.8;
    double half_latitude = sin((latitude_b - latitude_a) * radians / 2), half_longitude = sin((longitude_b - longitude_a) * radians / 2);
    double inside = half_latitude * half_latitude + cos(latitude_a * radians) * cos(latitude_b * radians) * half_longitude * half_longitude;
    return 2 * earth_radius * asin(sqrt(inside));
}
static int compare_seconds(const void *first, const void *second) { int32_t a = *(const int32_t *)first, b = *(const int32_t *)second; return (a > b) - (a < b); }

#define MINUTES_PER_DAY 1440
#define OLD_CUT_SECONDS 5400
#define OLD_WINDOW_MINUTES 15

// The statistics that need the travel time at every minute (direction "to" only). travel_seconds: 1440 values of one tile.
static void every_minute_statistics(const int32_t *travel_seconds, uint16_t *every_minute, uint16_t *cut_at_90, uint16_t *old_statistic) {
    for (int32_t hour = 0; hour < 24; hour++) {
        double sum_day_cap = 0, sum_cut = 0, sum_windows = 0;
        for (int32_t minute = 0; minute < 60; minute++) {
            int32_t travel = travel_seconds[hour * 60 + minute];
            sum_day_cap += travel > CEILING_SECONDS ? CEILING_SECONDS : travel; sum_cut += travel > OLD_CUT_SECONDS ? OLD_CUT_SECONDS : travel;
        }
        for (int32_t window = 0; window < 60 / OLD_WINDOW_MINUTES; window++) {
            int32_t sorted[OLD_WINDOW_MINUTES];
            for (int32_t minute = 0; minute < OLD_WINDOW_MINUTES; minute++) {
                int32_t travel = travel_seconds[hour * 60 + window * OLD_WINDOW_MINUTES + minute];
                sorted[minute] = travel > OLD_CUT_SECONDS ? NEVER : travel;
            }
            qsort(sorted, OLD_WINDOW_MINUTES, sizeof(int32_t), compare_seconds);
            int32_t median = sorted[OLD_WINDOW_MINUTES / 2];
            sum_windows += median > OLD_CUT_SECONDS ? OLD_CUT_SECONDS : median;
        }
        every_minute[hour] = (uint16_t)floor(sum_day_cap / 60 / 60 + 0.5); cut_at_90[hour] = (uint16_t)floor(sum_cut / 60 / 60 + 0.5);
        old_statistic[hour] = (uint16_t)floor(sum_windows / (60 / OLD_WINDOW_MINUTES) / 60 + 0.5);
    }
}

static FILE *open_output(const char *prefix, const char *ending) {
    char path[4096]; snprintf(path, sizeof path, "%s.%s", prefix, ending);
    FILE *file = fopen(path, "wb"); if (!file) { perror(path); exit(1); }
    return file;
}


static void*rd(const char*f,long*n){FILE*q=fopen(f,"rb");if(!q)stop("no",f);fseek(q,0,2);*n=ftell(q);rewind(q);void*p=malloc(*n+4);if(fread(p,1,*n,q)!=(size_t)*n)exit(1);fclose(q);return p;}
int main(int c,char**v){long n;int32_t*F=rd("feet-real.bin",&n);int nf=n/12;const int S=247160;int32_t*fo=calloc(S+2,4),*ft=malloc(4*nf+4),*fs=malloc(4*nf+4);
 for(int i=0;i<nf;i++)fo[F[3*i]+1]++;for(int i=0;i<S;i++)fo[i+1]+=fo[i];{int32_t*at=malloc(4*S+4);memcpy(at,fo,4*S);for(int i=0;i<nf;i++){int p=at[F[3*i]]++;ft[p]=F[3*i+1];fs[p]=F[3*i+2];}}
 if(set_stations(S,fo,ft,fs)!=0)stop("stations","");read_change_times("data/built/native/stations.raw.bin");
 int32_t t=load_day("data/built/native/service-day-weekday.raw.bin",0,CLOCK_LIMIT);if(choose_days(t,t,t)!=0)stop("days","");
 long m;int32_t*O=rd("homes-off.bin",&m);int nt=m/4-1;int32_t*Q=rd("homes-stop.bin",&m),*Z=rd("homes-sec.bin",&m),*G=rd("goals.bin",&m);int ng=m/4;int N=atoi(v[1]);if(ng>N)ng=N;
 int shifts[]={0,7,6,5,5,4,0},most[]={1<<30,1<<30,1<<30,1<<30,300,600,1<<30},from[]={0,0,0,0,0,0,0};
 static uint16_t A[2][24*20000],B[24*20000];double tm[2][7]={{0}},ts[2][7]={{0}};long long pr[2][7]={{0}},sk[2][7]={{0}},as[2][7]={{0}};static double er[2][7][4];
 int ED[]={15,30,40,50,60,90,120,180,240,300,360,480,720,1080};
 for(int g=0;g<ng;g++)for(int d=0;d<2;d++)for(int k=0;k<7;k++){bat_shift=shifts[k];bat_most=most[k];bat_from=from[k];int32_t zero=0;boardings_left=boardings_asked=0;double a=now_seconds();if(scan(d,1,&G[g],&zero,1)<0)stop("scan","");double b=now_seconds();
  uint16_t*o=k?B:A[d];for(int h=0;h<nt;h++)(d?every_second_means_from_place:every_second_means_to_place)(O[h+1]-O[h],Q+O[h],Z+O[h],NEVER,o+24*h);double e=now_seconds();
  tm[d][k]+=b-a;ts[d][k]+=e-b;pr[d][k]+=last_profile_pairs;sk[d][k]+=boardings_left;as[d][k]+=boardings_asked;
  if(k)for(int h=0;h<nt;h++){double x=0,y=0;for(int j=8;j<20;j++)x+=A[d][24*h+j],y+=B[24*h+j];x/=12;y/=12;int p=0,q=0;while(p<14&&x>=ED[p])p++;while(q<14&&y>=ED[q])q++;er[d][k][0]+=p==q;er[d][k][1]+=y-x;if(y-x>er[d][k][2])er[d][k][2]=y-x;er[d][k][3]+=fabs(y-x)>0.02*x+1;}}
 for(int d=0;d<2;d++)for(int k=0;k<7;k++)printf("%s 1/%d most %d s: search %.0f ms, 20000 homes %.0f ms, pairs %.2f M, left out %.0f%% | same colour %.2f%%, mean +%.2f min, largest +%.0f, over 2%%+1min %.2f%%\n",d?"from":"to  ",shifts[k]?1<<shifts[k]:0,most[k]>1e6?0:most[k],1e3*tm[d][k]/ng,1e3*ts[d][k]/ng,pr[d][k]/1e6/ng,100.*sk[d][k]/as[d][k],100*er[d][k][0]/ng/nt,er[d][k][1]/ng/nt,er[d][k][2],100*er[d][k][3]/ng/nt);}
