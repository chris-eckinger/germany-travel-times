// Travel times from all cells to a few places, with a fault in the timetable.   qc INPUTS CASE KIND OUT   (CASE: a file of plan.py or -; KIND 0 Monday to Thursday, 1 Friday)
#include "engine.c"
#include "inputs_fault.h"
static int32_t *rd(const char*p,int*n){FILE*x=fopen(p,"rb");if(!x){perror(p);exit(9);}fseek(x,0,SEEK_END);*n=ftell(x)/4;rewind(x);int32_t*a=malloc(4**n);if(fread(a,4,*n,x)!=(size_t)*n)exit(1);fclose(x);return a;}
int main(int c,char**v){(void)c;int nc,np;int32_t*col=rd("cols.i32",&nc),*pl=rd("places.i32",&np);
 if(v[2][0]!='-'){int32_t trips=829836,n=246884;uint8_t*b=malloc(trips+2*n);FILE*x=fopen(v[2],"rb");if(!x||fread(b,1,trips+2*n,x)!=(size_t)(trips+2*n))exit(7);fclose(x);fault_trip=b;fault_station=b+trips;fault_walk=b+trips+n;}
 load_inputs(v[1],atoi(v[3]));int32_t*off=malloc(4*(nc+1)),ne=0;for(int i=0;i<nc;i++){off[i]=ne;ne+=access_offsets[col[i]+1]-access_offsets[col[i]];}off[nc]=ne;
 int32_t*st=malloc(4*ne),*se=malloc(4*ne),*dw=malloc(4*nc),k=0;for(int i=0;i<nc;i++)for(int e=access_offsets[col[i]];e<access_offsets[col[i]+1];e++){st[k]=access_stations[e];int w=access_seconds[e],R=atoi(v[5]);se[k++]=R>1?(w+R/2)/R*R:w;}
 FILE*o=fopen(v[4],"wb");uint16_t*mi=malloc(48*nc);
 for(int j=0;j<np;j++){walk_straight(pl[j]);for(int i=0;i<nc;i++)dw[i]=direct_walk[col[i]];int s=access_offsets[pl[j]];if(scan(0,access_offsets[pl[j]+1]-s,access_stations+s,access_seconds+s,1)<0)exit(2);evaluate_tiles(nc,off,st,se,dw,0,mi);fwrite(mi,48,nc,o);}
 fclose(o);return 0;}
