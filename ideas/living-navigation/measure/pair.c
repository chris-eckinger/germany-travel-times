// shortest and usual travel time of the day from one place to a few towns, a quick look at suspicious values.  pair INPUTS NAME LAT LON NAME LAT LON … (from the first to all others)
#include "../../../engine/engine.c"
#include "inputs.h"
#include <math.h>
#include <stdlib.h>
static int near(double la,double lo){int b=0;double q=1e9;for(int i=0;i<tile_count;i++){double y=tile_latitude[i]/1e7-la,x=(tile_longitude[i]/1e7-lo)*.62,d=x*x+y*y;if(d<q){q=d;b=i;}}return b;}
int main(int c,char**v){int N=(c-2)/3;struct{const char*n;double a,o;}P[64];for(int i=0;i<N;i++){P[i].n=v[2+3*i];P[i].a=atof(v[3+3*i]);P[i].o=atof(v[4+3*i]);}
 for(int k=0;k<1;k++){load_inputs(v[1],k);int s=near(P[0].a,P[0].o);int a=access_offsets[s];scan(1,access_offsets[s+1]-a,access_stations+a,access_seconds+a,1);printf("kind %d from the first place: shortest / median of the day 6-20 h\n",k);
  for(int p=1;p<N;p++){int t=near(P[p].a,P[p].o);int32_t x[288];for(int m=0;m<288;m++)x[m]=CEILING_SECONDS;for(int e=access_offsets[t];e<access_offsets[t+1];e++)sample_through_station(access_stations[e],access_seconds[e],x);int32_t y[168];for(int m=0;m<168;m++)y[m]=x[72+m];for(int i=0;i<168;i++)for(int j=i+1;j<168;j++)if(y[j]<y[i]){int q=y[i];y[i]=y[j];y[j]=q;}printf("  %-15s %d:%02d  %d:%02d\n",P[p].n,y[0]/3600,y[0]/60%60,y[84]/3600,y[84]/60%60);}}return 0;}
