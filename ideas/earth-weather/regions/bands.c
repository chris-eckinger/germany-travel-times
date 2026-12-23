// bands INPUT KIND DIR OUTPREFIX tile...: per place u16 [tile][3] mean of the hours 6-9, 10-15, 16-19 in 1/40 min; u8 [tile] 1 = a counted hour without connection
#include "engine/engine.c"
#include "trials/search/inputs.h"
#include "engine/walks.c"
int main(int c,char**a){
 load_inputs(a[1],atoi(a[2]));int dir=atoi(a[3]),n=tile_count;uint16_t*m=malloc(48*(size_t)16384),*b=malloc(6*(size_t)n);uint8_t*g=malloc(n);
 if(begin_walks(n,access_offsets[n]))stop("bw","");
 int32_t*of=malloc(4*16385);for(int t=0;t<n;t+=16384){int q=n-t<16384?n-t:16384;for(int i=0;i<=q;i++)of[i]=access_offsets[t+i]-access_offsets[t];if(add_walks(q,of,access_stations+access_offsets[t],access_seconds+access_offsets[t]))stop("aw","");}
 int B[4]={6,10,16,20};double se=0,te=0;
 for(int p=5;p<c;p++){int t=atoi(a[p]),f=access_offsets[t];double x0=now_seconds();
  if(scan(dir,access_offsets[t+1]-f,access_stations+f,access_seconds+f,1)<0)stop("scan","");se+=now_seconds()-x0;x0=now_seconds();walk_straight(t);
  for(int x=0;x<n;x+=16384){int q=n-x<16384?n-x:16384;if(evaluate_walks(q,0,x,direct_walk+x,m))stop("ew","");for(int i=0;i<q;i++){int gap=0;for(int k=0;k<3;k++){int s=0;for(int h=B[k];h<B[k+1];h++){s+=m[i*24+h];gap|=m[i*24+h]>=1440;}b[(size_t)(x+i)*3+k]=s*40/(B[k+1]-B[k]);}g[x+i]=gap;}}
  te+=now_seconds()-x0;char nm[300];sprintf(nm,"%s%d.b",a[4],t);FILE*o=fopen(nm,"wb");fwrite(b,6,n,o);fclose(o);sprintf(nm,"%s%d.g",a[4],t);o=fopen(nm,"wb");fwrite(g,1,n,o);fclose(o);}
 fprintf(stderr,"T %d places search %.1f tiles %.1f\n",c-5,se,te);return 0;}
