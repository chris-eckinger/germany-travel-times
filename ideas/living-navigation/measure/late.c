// Average daytime travel time from homes TO each candidate place: by the timetable (0), with changes missed by chance (1), and with the last vehicle late too (2)
// late INPUTS FOLDER PROCESSES MODES ; FOLDER holds place.i32 home.i32 late.i32 (3 kinds x (n seconds, n weights in 1/1000))
#include "engine_late.c"
#include "inputs.h"
#include <unistd.h>
#include <sys/wait.h>
static int32_t *rd(const char*d,const char*f,int*n){char p[999];snprintf(p,999,"%s/%s",d,f);FILE*x=fopen(p,"rb");if(!x)exit(9);fseek(x,0,SEEK_END);*n=ftell(x)/4;rewind(x);int32_t*a=malloc(4**n);if(fread(a,4,*n,x)!=(size_t)*n)exit(1);fclose(x);return a;}
int main(int c,char**v){(void)c;const char*out=v[2];int parts=atoi(v[3]);load_inputs(v[1],0);int ns,nc,nl;int32_t*src=rd(out,"place.i32",&ns),*col=rd(out,"home.i32",&nc),*L=rd(out,"late.i32",&nl);
 char w[999];snprintf(w,999,"%s/weekday.bin",v[1]);Container day=read_container(v[1],"weekday.bin");int32_t nt;const uint8_t*tm=stream(&day,"trip_mode",&nt),*dt=stream(&day,"trip_deutschlandticket",&nt);
 late_kind=malloc(nt);for(int i=0;i<nt;i++)late_kind[i]=tm[i]!=2?0:dt[i]?1:2;                 // 0 bus, tram, underground, S-Bahn; 1 regional train; 2 long-distance train
 int steps=nl/6;
 int32_t*off=malloc(4*(nc+1)),ne=0;for(int i=0;i<nc;i++){off[i]=ne;ne+=access_offsets[col[i]+1]-access_offsets[col[i]];}off[nc]=ne;
 int32_t*st=malloc(4*ne),*se=malloc(4*ne),*dw=malloc(4*nc),k=0;for(int i=0;i<nc;i++)for(int e=access_offsets[col[i]];e<access_offsets[col[i]+1];e++){st[k]=access_stations[e];se[k++]=access_seconds[e];}
 int part=0;for(int p=1;p<parts;p++)if(!fork()){part=p;break;}
 char f[999];snprintf(f,999,"%s/l_%d.u16",out,part);FILE*o=fopen(f,"wb");uint16_t*mi=malloc(48*nc),*r=malloc(2*nc);double t[3]={0,0,0};int n=0;
 for(int s=part;s<ns;s+=parts){int pl=src[s];walk_straight(pl);for(int i=0;i<nc;i++)dw[i]=direct_walk[col[i]];int a=access_offsets[pl];
  for(const char*m=v[4];*m;m++){int q=*m-'0';
   for(int kd=0;kd<3;kd++){int64_t sum=0;for(int j=0;j<steps;j++){late_seconds[kd][j]=q?L[kd*2*steps+j]:0;late_weight[kd][j]=q?L[kd*2*steps+steps+j]:j==0?1000:0;sum+=(int64_t)late_seconds[kd][j]*late_weight[kd][j];}late_mean[kd]=q==2?sum/1000:0;}
   late_steps=steps;double t0=now_seconds();if(scan(0,access_offsets[pl+1]-a,access_stations+a,access_seconds+a,1)<0)exit(2);t[q]+=now_seconds()-t0;
   evaluate_tiles(nc,off,st,se,dw,0,mi);
   for(int i=0;i<nc;i++){int sum=0;for(int h=6;h<20;h++)sum+=mi[24*i+h];r[i]=(sum*10+7)/14;}
   fwrite(r,2,nc,o);}n++;}
 if(!part)fprintf(stderr,"seconds per search: %.2f %.2f %.2f\n",t[0]/n,t[1]/n,t[2]/n);
 fclose(o);if(!part)while(wait(0)>0);return 0;}
