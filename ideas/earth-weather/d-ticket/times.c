// bikefull INPUT KIND DIR OUTFOLDER BIKEFILE FIRST STEP: like full.c, but the place reaches some stations by bicycle; one float32 file per place
#include "engine/engine.c"
#include "inputs2.h"
#include "engine/walks.c"
int main(int c,char**a){
 load_inputs(a[1],atoi(a[2]));int dir=atoi(a[3]),n=tile_count;float*sum=calloc(4,n);uint16_t*m=malloc(48*(size_t)16384);
 if(begin_walks(n,access_offsets[n]))stop("bw","");
 int32_t*of=malloc(4*16385);for(int t=0;t<n;t+=16384){int q=n-t<16384?n-t:16384;for(int i=0;i<=q;i++)of[i]=access_offsets[t+i]-access_offsets[t];if(add_walks(q,of,access_stations+access_offsets[t],access_seconds+access_offsets[t]))stop("aw","");}
 float W[24]={0};for(int h=6;h<20;h++)W[h]=h<10||h>15?.1f:.2f/6;
 FILE*f=fopen(a[5],"r");int first=atoi(a[6]),step=atoi(a[7]),t,k;static int32_t st[20000],se[20000];double b=now_seconds();
 for(int line=0;fscanf(f,"%d %d",&t,&k)==2;line++){int e=0,o0=access_offsets[t];for(int i=o0;i<access_offsets[t+1];i++){st[e]=access_stations[i];se[e++]=access_seconds[i];}
  for(int i=0;i<k;i++){int x,y,j;if(fscanf(f,"%d:%d",&x,&y)!=2)stop("bike","");for(j=0;j<e&&st[j]!=x;j++);if(j<e){if(y<se[j])se[j]=y;}else{st[e]=x;se[e++]=y;}}
  if(line%step!=first)continue;if(scan(dir,e,st,se,1)<0)stop("scan","");walk_straight(t);memset(sum,0,4*(size_t)n);
  for(int x=0;x<n;x+=16384){int q=n-x<16384?n-x:16384;if(evaluate_walks(q,0,x,direct_walk+x,m))stop("ew","");for(int i=0;i<q;i++)for(int h=6;h<20;h++)sum[x+i]+=W[h]*m[i*24+h];}
  char name[500];snprintf(name,500,"%s/%d",a[4],line);FILE*o=fopen(name,"wb");fwrite(sum,4,n,o);fclose(o);}
 fprintf(stderr,"%.1f s\n",now_seconds()-b);return 0;}
