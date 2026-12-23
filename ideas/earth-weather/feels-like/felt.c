// felt STATIONS CONN WALKS ORIGINS OUT PART PARTS : per origin and station the mean over departures (6 to 20 h, every 40 min) of
// total minutes, first wait, waits at changes, walks between stops, number of changes; quickest trip, 3 min per change; and the largest number of departures reached
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct{int t,f,g,d,a,k;}C;typedef struct{int f,g,s;}W;typedef struct{float w0,w,k;int c;}L;
void*rd(const char*p,size_t z,long*n){FILE*f=fopen(p,"rb");fseek(f,0,2);long s=ftell(f);rewind(f);void*b=malloc(s);if(fread(b,1,s,f)!=s)exit(1);*n=s/z;fclose(f);return b;}
int main(int c,char**v){int N=atoi(v[1]);long n,m,o;C*x=rd(v[2],sizeof(C),&n);W*w=rd(v[3],sizeof(W),&m);int*O=rd(v[4],4,&o);int P=atoi(v[6]),R=atoi(v[7]),T=0;for(long i=0;i<n;i++)if(x[i].t>=T)T=x[i].t+1;
 int*of=calloc(N+2,4);for(long i=0;i<m;i++)of[w[i].f+1]++;for(int i=0;i<N;i++)of[i+1]+=of[i];int*A=malloc(4*N),*B=malloc(4*N);char*on=malloc(T);L*la=malloc(N*sizeof(L)),*lb=malloc(N*sizeof(L)),*lt=malloc(T*sizeof(L));int*re=malloc(4*N);/* lb.c = trips used so far; time ready = B */
 float*S=malloc(20L*N);char nm[500];snprintf(nm,500,"%s_%d",v[5],P);FILE*f=fopen(nm,"wb");
 for(int q=P;q<o;q+=R){memset(S,0,20L*N);memset(re,0,4*N);for(int t=21600;t<72000;t+=2400){int e=t+43200;for(int i=0;i<N;i++)A[i]=B[i]=e;memset(on,0,T);L z0={0,0,0,0};A[O[q]]=B[O[q]]=t;la[O[q]]=lb[O[q]]=z0;for(int j=of[O[q]];j<of[O[q]+1];j++){int g=w[j].g;A[g]=B[g]=t+w[j].s;L y=z0;y.k=w[j].s;la[g]=lb[g]=y;}
   long l=0,h=n;while(l<h){long k=(l+h)/2;if(x[k].d<t)l=k+1;else h=k;}
   // arrival time that belongs to lb[f] is needed for the wait: kept in ar
   static int*ar=0;if(!ar)ar=malloc(4*N);for(int i=0;i<N;i++)ar[i]=A[i];
   for(long i=l;i<n&&x[i].d<e;i++){C*y=x+i;if(!on[y->t]){if(!(y->k&1)||B[y->f]>y->d)continue;on[y->t]=1;L u=lb[y->f];float wa=y->d-ar[y->f];if(u.c)u.w+=wa;else u.w0+=wa;u.c++;lt[y->t]=u;}
    if((y->k&2)&&y->a<A[y->g]){int g=y->g;A[g]=y->a;la[g]=lt[y->t];if(y->a+180<B[g]){B[g]=y->a+180;ar[g]=y->a;lb[g]=lt[y->t];}
     for(int j=of[g];j<of[g+1];j++){int r=w[j].g,z=y->a+w[j].s;L u=lt[y->t];u.k+=w[j].s;if(z<A[r]){A[r]=z;la[r]=u;}if(z+60<B[r]){B[r]=z+60;ar[r]=z;lb[r]=u;}}}}
   for(int i=0;i<N;i++)if(A[i]<e){re[i]++;S[i*5L]+=(A[i]-t)/60.f;S[i*5L+1]+=la[i].w0/60;S[i*5L+2]+=la[i].w/60;S[i*5L+3]+=la[i].k/60;S[i*5L+4]+=la[i].c>1?la[i].c-1:0;}}
  for(int i=0;i<N;i++)for(int j=0;j<5;j++)S[i*5L+j]=re[i]==21?S[i*5L+j]/21:-1;fwrite(S,20,N,f);}return 0;}
