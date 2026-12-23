// combo INPUT KIND DIR OUT tile:w:u ... -> exact weighted sums (w) at the tiles of $AT, station sums with w and with u; overall value
#include "engine/engine.c"
#include "inputs2.h"
int main(int c,char**a){
 load_inputs(a[1],atoi(a[2]));int dir=atoi(a[3]);FILE*pf=fopen(getenv("AT"),"r");static int32_t at[40000];int n=0;while(fscanf(pf,"%d",at+n)==1)n++;
 int32_t*of=malloc(4*(n+1)),*st=malloc(1200*n),*se=malloc(1200*n),*dw=malloc(4*n);int e=0;
 for(int z=0;z<n;z++){of[z]=e;for(int k=access_offsets[at[z]];k<access_offsets[at[z]+1];k++){st[e]=access_stations[k];se[e++]=access_seconds[k];}}of[n]=e;
 float W[24]={0};for(int h=6;h<20;h++)W[h]=h<10||h>15?.1f:.2f/6;
 uint16_t*m=malloc(48*n);float*x=calloc(4,n),*s1=calloc(4,station_count),*s2=calloc(4,station_count);double ts=0;
 for(int p=5;p<c;p++){int t=atoi(a[p]);char*q=strchr(a[p],':')+1;float w=atof(q),u=atof(strchr(q,':')+1);int f=access_offsets[t];
  if(scan(dir,access_offsets[t+1]-f,access_stations+f,access_seconds+f,1)<0)stop("scan","");
  walk_straight(t);for(int z=0;z<n;z++)dw[z]=direct_walk[at[z]];evaluate_tiles(n,of,st,se,dw,0,m);
  for(int z=0;z<n;z++)for(int h=6;h<20;h++)x[z]+=w*W[h]*m[z*24+h];
  const uint16_t*v=hourly();for(int z=0;z<station_count;z++){float g=0;for(int h=6;h<20;h++)g+=W[h]*v[(size_t)z*24+h];s1[z]+=w*g;s2[z]+=u*g;}}
 FILE*o=fopen(a[4],"wb");fwrite(x,4,n,o);fwrite(s1,4,station_count,o);fwrite(s2,4,station_count,o);fclose(o);return 0;}
