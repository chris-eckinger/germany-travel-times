// sample INPUT KIND DIRECTION STRIDE OUT TILES...: u16 minutes [place][sampled tile][24]
#include "engine/engine.c"
#include "inputs2.h"
int main(int c,char**a){
 load_inputs(a[1],atoi(a[2]));int dir=atoi(a[3]),stride=atoi(a[4]);FILE*o=fopen(a[5],"wb");
 int n=0;int32_t*off=malloc(4*(tile_count/stride+2)),*st=malloc(4*(size_t)access_offsets[tile_count]),*se=malloc(4*(size_t)access_offsets[tile_count]),*dw=malloc(4*(size_t)tile_count);
 int e=0;for(int t=0;t<tile_count;t+=stride){off[n++]=e;for(int k=access_offsets[t];k<access_offsets[t+1];k++){st[e]=access_stations[k];se[e++]=access_seconds[k];}}off[n]=e;
 uint16_t*m=malloc(48*(size_t)n);double t0=now_seconds(),sx=0;
 for(int p=6;p<c;p++){int t=atoi(a[p]),f=access_offsets[t];
  double b=now_seconds();if(scan(dir,access_offsets[t+1]-f,access_stations+f,access_seconds+f,1)<0)stop("scan","");sx+=now_seconds()-b;
  walk_straight(t);for(int i=0;i<n;i++)dw[i]=direct_walk[i*stride];
  evaluate_tiles(n,off,st,se,dw,0,m);fwrite(m,48,n,o);}
 fclose(o);fprintf(stderr,"%d places %d tiles, search per place %.3f s, all %.1f\n",c-6,n,sx/(c-6),now_seconds()-t0);return 0;}
