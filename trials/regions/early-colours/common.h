#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#include <time.h>
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec*1e-9;}
static void *rd(const char *dir,const char *name,size_t *count,size_t w){char p[600];snprintf(p,600,"%s/%s",dir,name);FILE*f=fopen(p,"rb");if(!f){perror(p);exit(1);}fseek(f,0,SEEK_END);size_t n=ftell(f);rewind(f);void*b=malloc(n+16);if(fread(b,1,n,f)!=n)exit(1);fclose(f);if(count)*count=n/w;return b;}
typedef struct{size_t trips,hops,nmis,nlr,nld;int32_t*first,*start;uint16_t*th;uint8_t*mode;int32_t*arr;uint16_t*ride,*dwell;uint8_t*flags;int32_t*mh,*ms,*lrh,*lrs,*ldh,*lds;}Day;
static Day load_day(const char*d){Day x;x.first=rd(d,"trip_first_station.Int32Array",&x.trips,4);x.start=rd(d,"trip_start_time.Int32Array",0,4);x.th=rd(d,"trip_hops.Uint16Array",0,2);x.mode=rd(d,"trip_mode.Uint8Array",0,1);
 x.arr=rd(d,"hop_arrival_station.Int32Array",&x.hops,4);x.ride=rd(d,"hop_ride.Uint16Array",0,2);x.dwell=rd(d,"hop_dwell.Uint16Array",0,2);x.flags=rd(d,"hop_flags.Uint8Array",0,1);
 x.mh=rd(d,"mismatch_hop.Int32Array",&x.nmis,4);x.ms=rd(d,"mismatch_station.Int32Array",0,4);x.lrh=rd(d,"long_ride_hop.Int32Array",&x.nlr,4);x.lrs=rd(d,"long_ride_seconds.Int32Array",0,4);x.ldh=rd(d,"long_dwell_hop.Int32Array",&x.nld,4);x.lds=rd(d,"long_dwell_seconds.Int32Array",0,4);return x;}
