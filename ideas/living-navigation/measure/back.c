// Average daytime minutes from all cells to a place, with one group of railway stations closed (-1: none).   back INPUTS FOLDER JOBS OUT PROCESSES
// FOLDER holds cols.i32 and group.i32 (per station its group or -1); JOBS holds pairs (place, group)
#include "engine_back.c"
#include "inputs.h"
#include <unistd.h>
#include <sys/wait.h>
static int32_t *rd(const char*p,int*n){FILE*x=fopen(p,"rb");if(!x){perror(p);exit(9);}fseek(x,0,SEEK_END);*n=ftell(x)/4;rewind(x);int32_t*a=malloc(4**n);if(fread(a,4,*n,x)!=(size_t)*n)exit(1);fclose(x);return a;}
int main(int c,char**v){(void)c;char f[999];int nc,ng,nj;load_inputs(v[1],0);snprintf(f,999,"%s/cols.i32",v[2]);int32_t*col=rd(f,&nc);snprintf(f,999,"%s/group.i32",v[2]);int32_t*gr=rd(f,&ng),*job=rd(v[3],&nj);nj/=2;closed=calloc(station_count+1,1);if(ng<station_count)exit(8);
 int32_t*off=malloc(4*(nc+1)),ne=0;for(int i=0;i<nc;i++){off[i]=ne;ne+=access_offsets[col[i]+1]-access_offsets[col[i]];}off[nc]=ne;
 int32_t*st=malloc(4*ne),*se=malloc(4*ne),*dw=malloc(4*nc),k=0;for(int i=0;i<nc;i++)for(int e=access_offsets[col[i]];e<access_offsets[col[i]+1];e++){st[k]=access_stations[e];se[k++]=access_seconds[e];}
 int parts=atoi(v[5]),part=0;for(int p=1;p<parts;p++)if(!fork()){part=p;break;}
 snprintf(f,999,"%s_%d.u16",v[4],part);FILE*o=fopen(f,"wb");uint16_t*mi=malloc(48*nc),*r=malloc(2*nc);
 for(int j=part;j<nj;j+=parts){int pl=job[2*j],g=job[2*j+1];for(int s=0;s<station_count;s++)closed[s]=g>=0&&gr[s]==g;walk_straight(pl);for(int i=0;i<nc;i++)dw[i]=direct_walk[col[i]];int a=access_offsets[pl];
  if(scan(0,access_offsets[pl+1]-a,access_stations+a,access_seconds+a,1)<0)exit(2);evaluate_tiles(nc,off,st,se,dw,0,mi);
  for(int i=0;i<nc;i++){int sum=0;for(int h=6;h<20;h++)sum+=mi[24*i+h];r[i]=(sum*10+7)/14;}fwrite(r,2,nc,o);}
 fclose(o);if(!part)while(wait(0)>0);return 0;}
