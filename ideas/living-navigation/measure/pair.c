// shortest and usual travel time of the day from one place to a few towns, a quick look at suspicious values.  pair INPUTS
#include "../../../engine/engine.c"
#include "inputs.h"
#include <math.h>
static int near(double la,double lo){int b=0;double q=1e9;for(int i=0;i<tile_count;i++){double y=tile_latitude[i]/1e7-la,x=(tile_longitude[i]/1e7-lo)*.62,d=x*x+y*y;if(d<q){q=d;b=i;}}return b;}
int main(int c,char**v){static const struct{const char*n;double a,o;}P[]={{"Berlin Hbf",52.5251,13.3694},{"Berlin-Spandau",52.5345,13.1974},{"Wolfsburg",52.4295,10.7880},{"Hannover",52.3768,9.7410},{"Hamburg",53.5530,10.0063},{"Koeln",50.9432,6.9586},{"Goettingen",51.5368,9.9264},{"Leipzig",51.3455,12.3815},{"Muenchen",48.1402,11.5583},{"Stendal",52.5952,11.8530},{"Magdeburg",52.1304,11.6270},{"Halle",51.4777,11.9870},{"Erfurt",50.9725,11.0383},{"Frankfurt",50.1071,8.6638}};int N=14;
 for(int k=0;k<4;k++){load_inputs(v[1],k);int s=near(P[0].a,P[0].o);int a=access_offsets[s];scan(1,access_offsets[s+1]-a,access_stations+a,access_seconds+a,1);printf("kind %d from Berlin Hbf: shortest / median of the day 6-20 h\n",k);
  for(int p=1;p<N;p++){int t=near(P[p].a,P[p].o);int32_t x[288];for(int m=0;m<288;m++)x[m]=CEILING_SECONDS;for(int e=access_offsets[t];e<access_offsets[t+1];e++)sample_through_station(access_stations[e],access_seconds[e],x);int32_t y[168];for(int m=0;m<168;m++)y[m]=x[72+m];for(int i=0;i<168;i++)for(int j=i+1;j<168;j++)if(y[j]<y[i]){int q=y[i];y[i]=y[j];y[j]=q;}printf("  %-15s %d:%02d  %d:%02d\n",P[p].n,y[0]/3600,y[0]/60%60,y[84]/3600,y[84]/60%60);}}}
