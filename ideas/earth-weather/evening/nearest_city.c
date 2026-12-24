// nearest_city INPUT KIND DIR OUT TILES...: u16 minutes [tile][24], the quickest of all the given cities in each hour
#include "engine/engine.c"
#include "trials/search/inputs.h"
#include "engine/walks.c"
int main(int c,char**a){
 load_inputs(a[1],atoi(a[2]));int dir=atoi(a[3]),n=tile_count;uint16_t*best=malloc(48*(size_t)n),*m=malloc(48*(size_t)16384);memset(best,255,48*(size_t)n);
 if(begin_walks(n,access_offsets[n]))stop("bw","");
 int32_t*of=malloc(4*16385);for(int t=0;t<n;t+=16384){int q=n-t<16384?n-t:16384;for(int i=0;i<=q;i++)of[i]=access_offsets[t+i]-access_offsets[t];if(add_walks(q,of,access_stations+access_offsets[t],access_seconds+access_offsets[t]))stop("aw","");}
 for(int p=5;p<c;p++){int t=atoi(a[p]),f=access_offsets[t];
  if(scan(dir,access_offsets[t+1]-f,access_stations+f,access_seconds+f,1)<0)stop("scan","");walk_straight(t);
  for(int x=0;x<n;x+=16384){int q=n-x<16384?n-x:16384;if(evaluate_walks(q,0,x,direct_walk+x,m))stop("ew","");uint16_t*b=best+24*(size_t)x;for(int i=0;i<q*24;i++)if(m[i]<b[i])b[i]=m[i];}}
 FILE*o=fopen(a[4],"wb");fwrite(best,48,n,o);fclose(o);return 0;}
