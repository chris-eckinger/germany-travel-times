// full INPUT KIND DIR OUT tile:weight ... -> weighted sum of the overall value (float32 per tile)
#include "engine/engine.c"
#include "trials/search/inputs.h"
#include "engine/walks.c"
int main(int c,char**a){
 load_inputs(a[1],atoi(a[2]));int dir=atoi(a[3]),n=tile_count;float*sum=calloc(4,n);uint16_t*m=malloc(48*(size_t)16384);
 if(begin_walks(n,access_offsets[n]))stop("bw","");
 int32_t*of=malloc(4*16385);for(int t=0;t<n;t+=16384){int q=n-t<16384?n-t:16384;for(int i=0;i<=q;i++)of[i]=access_offsets[t+i]-access_offsets[t];if(add_walks(q,of,access_stations+access_offsets[t],access_seconds+access_offsets[t]))stop("aw","");}
 double t0=now_seconds(),se=0;float W[24]={0};for(int h=6;h<20;h++)W[h]=h<10||h>15?.1f:.2f/6;
 for(int p=5;p<c;p++){int t=atoi(a[p]);float w=atof(strchr(a[p],':')+1);int f=access_offsets[t];double b=now_seconds();
  if(scan(dir,access_offsets[t+1]-f,access_stations+f,access_seconds+f,1)<0)stop("scan","");se+=now_seconds()-b;walk_straight(t);
  for(int x=0;x<n;x+=16384){int q=n-x<16384?n-x:16384;if(evaluate_walks(q,0,x,direct_walk+x,m))stop("ew","");for(int i=0;i<q;i++){float s=0;for(int h=6;h<20;h++)s+=W[h]*m[i*24+h];sum[x+i]+=w*s;}}}
 fprintf(stderr,"T %d places %.1f s (search %.1f)\n",c-5,now_seconds()-t0,se);FILE*o=fopen(a[4],"wb");fwrite(sum,4,n,o);fclose(o);return 0;}
