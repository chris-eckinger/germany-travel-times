/* Groups of trips taken out alone and together. knock_out <folder> <first origin> <number> : per origin and scenario the mean minutes to residents near (weight falls with distance, 25 km), 4 departures */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef struct{int d,e,a,b,t,g,f;}C;
static void*rd(const char*w,const char*p,long*n){char b[400];sprintf(b,"%s/%s",w,p);FILE*f=fopen(b,"rb");fseek(f,0,2);*n=ftell(f);rewind(f);void*x=malloc(*n);if(fread(x,1,*n,f)!=(size_t)*n)exit(1);fclose(f);return x;}
#define INF 1000000000
int main(int z_,char**v){long n;C*c=rd(v[1],"c.bin",&n);long nc=n/sizeof(C);int*fi=rd(v[1],"fi.bin",&n);long ns=n/4-1;int*f=rd(v[1],"f.bin",&n),*pi=rd(v[1],"pi.bin",&n);long np=n/4-1;int*p=rd(v[1],"p.bin",&n);double*q=rd(v[1],"q.bin",&n);
 int nt=0;for(long i=0;i<nc;i++)if(c[i].t>=nt)nt=c[i].t+1;int*arr=malloc(ns*4),*seen=malloc(nt*4);char*st=malloc(ns);memset(seen,-1,nt*4L);int stamp=0;
 int out[]={0,1,3,4,8,12,5,9,13,15},S=10,times[]={7*3600+600,11*3600+1500,16*3600+900,20*3600+2100},hor=5*3600;
 for(int o=atoi(v[2]);o<atoi(v[2])+atoi(v[3]);o++){printf("%d",o);
  for(int s=0;s<S;s++){double A=0,W=0;for(int k=0;k<4;k++){int t0=times[k];stamp++;for(int i=0;i<ns;i++)arr[i]=INF;memset(st,0,ns);
    for(int i=pi[o];i<pi[o+1];i++){int x=p[2*i],y=t0+p[2*i+1];if(y<arr[x]){arr[x]=y;st[x]=1;}}
    long lo=0,hi=nc;while(lo<hi){long m=(lo+hi)/2;if(c[m].d<t0)lo=m+1;else hi=m;}
    for(long i=lo;i<nc&&c[i].d<t0+hor;i++){C*x=c+i;if(x->g&out[s])continue;
     if(seen[x->t]!=stamp){if(!(x->f&1)||arr[x->a]>=INF)continue;if(arr[x->a]+(st[x->a]?0:120)>x->d)continue;seen[x->t]=stamp;}
     if((x->f&2)&&x->e<arr[x->b]){arr[x->b]=x->e;st[x->b]=0;for(int j=fi[x->b];j<fi[x->b+1];j++){int y=f[2*j],e=x->e+f[2*j+1];if(e<arr[y]){arr[y]=e;st[y]=1;}}}}
    for(int j=0;j<np;j++){double d=hypot(q[4*j]-q[4*o],q[4*j+1]-q[4*o+1])/1000;if(d>120||d<.3)continue;double w=exp(-d/25),y=d*975;if(y>hor)y=hor;for(int i=pi[j];i<pi[j+1];i++){int e=arr[p[2*i]];if(e<INF&&e+p[2*i+1]-t0<y)y=e+p[2*i+1]-t0;}A+=w*y;W+=w;}}
   printf(" %.2f",A/W/60);}
  printf("\n");fflush(stdout);}}
