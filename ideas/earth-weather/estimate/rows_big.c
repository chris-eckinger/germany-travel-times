// rows INPUT KIND DIR OUT PLACEFILE FROM COUNT TILEFILE: u16 [place][tile][4] in 1/40 min: mean of the hours 6-9, 10-15, 16-19, 20-5
#include "engine/engine.c"
#include "trials/search/inputs.h"
static int32_t at[4400000],pl[20000];
static int list(const char*f,int32_t*o){FILE*p=fopen(f,"r");int n=0;while(fscanf(p,"%d",o+n)==1)n++;fclose(p);return n;}
int main(int c,char**a){
 load_inputs(a[1],atoi(a[2]));int dir=atoi(a[3]),np=list(a[5],pl),n=list(a[8],at),b=atoi(a[6]),k=atoi(a[7]);if(b+k>np)k=np-b;
 long tot=0;for(int i=0;i<n;i++)tot+=access_offsets[at[i]+1]-access_offsets[at[i]];int32_t*off=malloc(4*(n+1)),*st=malloc(4*tot),*se=malloc(4*tot),*dw=malloc(4*n);int e=0;
 for(int z=0;z<n;z++){int t=at[z];off[z]=e;for(int j=access_offsets[t];j<access_offsets[t+1];j++){st[e]=access_stations[j];se[e++]=access_seconds[j];}}off[n]=e;
 uint16_t*m=malloc(48*(size_t)n),*o=malloc(8*(size_t)n);FILE*f=fopen(a[4],"wb");double t0=now_seconds();
 for(int p=b;p<b+k;p++){int t=pl[p],s=access_offsets[t];if(scan(dir,access_offsets[t+1]-s,access_stations+s,access_seconds+s,1)<0)stop("scan","");
  walk_straight(t);for(int i=0;i<n;i++)dw[i]=direct_walk[at[i]];evaluate_tiles(n,off,st,se,dw,0,m);
  for(int i=0;i<n;i++){int S[4]={0};for(int h=0;h<24;h++)S[h<6||h>19?3:h<10?0:h<16?1:2]+=m[i*24+h];o[i*4]=S[0]*10;o[i*4+1]=S[1]*40/6;o[i*4+2]=S[2]*10;o[i*4+3]=S[3]*4;}
  fwrite(o,8,n,f);}
 fclose(f);fprintf(stderr,"T %d places %d tiles %.1f s\n",k,n,now_seconds()-t0);return 0;}
