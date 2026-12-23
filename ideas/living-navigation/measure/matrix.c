// Average minutes per part of the day from chosen tiles to chosen tiles, natively, several processes side by side.
//   matrix INPUTS FOLDER KIND(0) DIRECTION(1 = from) PROCESSES ; INPUTS: written by trials/search/export_inputs.mjs (branch claude/research-search)
//   FOLDER holds src.i32 and cols.i32 (tile numbers, 32 bits each) and gets m<direction>_<process>.u16 (4 values per pair, tenths of minutes)
#include "../../../engine/engine.c"
#include "inputs.h"   // from trials/search on branch claude/research-search
#include <unistd.h>
#include <sys/wait.h>
static int32_t *rd(const char*d,const char*f,int*n){char p[999];snprintf(p,999,"%s/%s",d,f);FILE*x=fopen(p,"rb");fseek(x,0,SEEK_END);*n=ftell(x)/4;rewind(x);int32_t*a=malloc(4**n);if(fread(a,4,*n,x)!=(size_t)*n)exit(1);fclose(x);return a;}
int main(int c,char**v){ // in out kind direction parts
 const char*out=v[2];int kind=atoi(v[3]),dir=atoi(v[4]),parts=atoi(v[5]);load_inputs(v[1],kind);
 int ns,nc;int32_t*src=rd(out,"src.i32",&ns),*col=rd(out,"cols.i32",&nc);
 int32_t*off=malloc(4*(nc+1)),ne=0;for(int i=0;i<nc;i++){off[i]=ne;ne+=access_offsets[col[i]+1]-access_offsets[col[i]];}off[nc]=ne;
 int32_t*st=malloc(4*ne),*se=malloc(4*ne),*dw=malloc(4*nc),k=0;for(int i=0;i<nc;i++)for(int e=access_offsets[col[i]];e<access_offsets[col[i]+1];e++){st[k]=access_stations[e];se[k++]=access_seconds[e];}
 int part=0;for(int p=1;p<parts;p++)if(!fork()){part=p;break;}
 char f[999];snprintf(f,999,"%s/m%d_%d.u16",out,dir,part);FILE*o=fopen(f,"wb");uint16_t*mi=malloc(48*nc),*r=malloc(8*nc);
 static const int P[4][11]={{6,7,8,9,-1},{10,11,12,13,14,15,-1},{16,17,18,19,-1},{20,21,22,23,0,1,2,3,4,5,-1}};
 double t0=now_seconds();int done=0;
 for(int s=part;s<ns;s+=parts){int pl=src[s];walk_straight(pl);for(int i=0;i<nc;i++)dw[i]=direct_walk[col[i]];
  int a=access_offsets[pl];if(scan(dir,access_offsets[pl+1]-a,access_stations+a,access_seconds+a,1)<0)exit(2);
  evaluate_tiles(nc,off,st,se,dw,0,mi);
  for(int i=0;i<nc;i++)for(int q=0;q<4;q++){int sum=0,n=0;for(;P[q][n]>=0;n++)sum+=mi[24*i+P[q][n]];r[4*i+q]=(sum*10+n/2)/n;}
  fwrite(r,2,4*nc,o);if(++done%50==0)fprintf(stderr,"part %d: %d %.0fs\n",part,done,now_seconds()-t0);}
 fclose(o);if(!part)while(wait(0)>0);return 0;}
