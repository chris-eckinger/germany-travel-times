// The edges of a day together: exact arrival when leaving home at 8:00, exact last departure to be home by 22:00 (5-minute grid),
// and the 24 hourly values in both directions that the page has.   dayedge INPUTS FOLDER PROCESSES ; FOLDER holds src.i32 and cols.i32
#include "../../../engine/engine.c"
#include "inputs.h"
#include <unistd.h>
#include <sys/wait.h>
static int32_t *rd(const char*d,const char*f,int*n){char p[999];snprintf(p,999,"%s/%s",d,f);FILE*x=fopen(p,"rb");fseek(x,0,SEEK_END);*n=ftell(x)/4;rewind(x);int32_t*a=malloc(4**n);if(fread(a,4,*n,x)!=(size_t)*n)exit(1);fclose(x);return a;}
int main(int c,char**v){(void)c;const char*out=v[2];int parts=atoi(v[3]);load_inputs(v[1],0);int ns,nc;int32_t*src=rd(out,"src.i32",&ns),*col=rd(out,"cols.i32",&nc);
 int32_t*off=malloc(4*(nc+1)),ne=0;for(int i=0;i<nc;i++){off[i]=ne;ne+=access_offsets[col[i]+1]-access_offsets[col[i]];}off[nc]=ne;
 int32_t*st=malloc(4*ne),*se=malloc(4*ne),*dw=malloc(4*nc),k=0;for(int i=0;i<nc;i++)for(int e=access_offsets[col[i]];e<access_offsets[col[i]+1];e++){st[k]=access_stations[e];se[k++]=access_seconds[e];}
 int part=0;for(int p=1;p<parts;p++)if(!fork()){part=p;break;}
 char f[999];snprintf(f,999,"%s/e_%d.u16",out,part);FILE*o=fopen(f,"wb");uint16_t*mi=malloc(48*nc),*r=malloc(2*nc);
 for(int s=part;s<ns;s+=parts){int pl=src[s];walk_straight(pl);for(int i=0;i<nc;i++)dw[i]=direct_walk[col[i]];int a=access_offsets[pl];
  for(int dir=1;dir>=0;dir--){if(scan(dir,access_offsets[pl+1]-a,access_stations+a,access_seconds+a,1)<0)exit(2);
   evaluate_tiles(nc,off,st,se,dw,0,mi);
   for(int i=0;i<nc;i++){int32_t t[SAMPLES_PER_DAY];for(int m=0;m<SAMPLES_PER_DAY;m++)t[m]=dw[i]>=0&&dw[i]<CEILING_SECONDS?dw[i]:CEILING_SECONDS;
    for(int e=off[i];e<off[i+1];e++)sample_through_station(st[e],se[e],t);
    if(dir)r[i]=(8*3600+t[96]+30)/60;else{int m=SAMPLES_PER_DAY-1;while(m>=0&&m*300+t[m]>22*3600)m--;r[i]=m<0?0:m*5;}}
   fwrite(r,2,nc,o);fwrite(mi,48,nc,o);}}
 fclose(o);if(!part)while(wait(0)>0);return 0;}
