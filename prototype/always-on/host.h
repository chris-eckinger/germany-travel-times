// after including an engine: loads base + tables
#include "common.h"
static int32_t load_table_(Day*x,int lo,int hi){int t=begin_table(x->trips,x->hops);if(t<0){fprintf(stderr,"begin %d\n",t);exit(1);}int kr=finish_table(t,x->first,x->start,x->th,x->mode,x->arr,x->ride,x->dwell,x->flags,x->nmis,x->mh,x->ms,x->nlr,x->lrh,x->lrs,x->nld,x->ldh,x->lds,lo,hi);if(kr<0){fprintf(stderr,"finish %d\n",kr);exit(1);}return t;}
static int32_t NS;static int32_t*FO,*FT,*FS;static uint8_t*CR;static int32_t*ROWS;static uint32_t*TO;static int32_t*TS;static uint16_t*TW;static size_t NT;static uint32_t*TPOP;static int32_t*TLA,*TLO;
static void load_base(const char*b){size_t n;FO=rd(b,"fp_offsets.i4",&n,4);NS=n-1;FT=rd(b,"fp_targets.i4",0,4);FS=rd(b,"fp_seconds.i4",0,4);CR=rd(b,"change_row.u1",0,1);size_t rr;ROWS=rd(b,"change_rows.i4",&rr,16);
 TO=rd(b,"tile_accessOffsets.Uint32Array",&n,4);NT=n-1;TS=rd(b,"tile_accessStations.Int32Array",0,4);TW=rd(b,"tile_accessSeconds.Uint16Array",0,2);TPOP=rd(b,"tile_population.Uint32Array",0,4);TLA=rd(b,"tile_latitudeE7.Int32Array",0,4);TLO=rd(b,"tile_longitudeE7.Int32Array",0,4);
 if(set_stations(NS,FO,FT,FS)||set_change_times(CR,rr,ROWS)){fprintf(stderr,"stations\n");exit(1);}}
