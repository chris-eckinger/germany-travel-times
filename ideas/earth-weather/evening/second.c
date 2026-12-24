// second STATIONS CONN WALKS SOURCES(int stop,int seconds) OUT : second opinion, a plain search over the timetable. Per stop the mean minutes from the quickest city for each hour 8 to 23, departures every 10 min, 9 h ahead
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct{int t,f,g,d,a,k;}C;typedef struct{int f,g,s;}W;
void*rd(const char*p,size_t z,long*n){FILE*f=fopen(p,"rb");fseek(f,0,2);long s=ftell(f);rewind(f);void*b=malloc(s);if(fread(b,1,s,f)!=s)exit(1);*n=s/z;fclose(f);return b;}
int main(int c,char**v){int N=atoi(v[1]),T=0;long n,m,o;C*x=rd(v[2],sizeof(C),&n);W*w=rd(v[3],sizeof(W),&m);int*O=rd(v[4],8,&o);for(long i=0;i<n;i++)if(x[i].t>=T)T=x[i].t+1;
 int*of=calloc(N+2,4);for(long i=0;i<m;i++)of[w[i].f+1]++;for(int i=0;i<N;i++)of[i+1]+=of[i];int*A=malloc(4*N),*B=malloc(4*N),*on=calloc(2*T,4),run=0;float*S=calloc(4,16*(size_t)N);
 for(int h=8;h<24;h++)for(int t=h*3600;t<h*3600+3600;t+=600){int e=t+32400;run++;for(int i=0;i<N;i++)A[i]=B[i]=e;
  for(long q=0;q<o;q++){int s=O[2*q],z=t+O[2*q+1];if(z<A[s])A[s]=B[s]=z;}
  for(int day=0;day<2;day++){int D=day*86400;long l=0,u=n;while(l<u){long k=(l+u)/2;if(x[k].d+D<t)l=k+1;else u=k;}
   // the second day begins while late trips of the first are still running: both are read, first the first day; night trips across are few
   for(long i=l;i<n&&x[i].d+D<e;i++){C*y=x+i;int g=y->g,r0=y->t+day*T,a=y->a+D;if(on[r0]!=run){if(!(y->k&1)||B[y->f]>y->d+D)continue;on[r0]=run;}
    if((y->k&2)&&a<A[g]){A[g]=a;if(a+180<B[g])B[g]=a+180;for(int j=of[g];j<of[g+1];j++){int r=w[j].g,k=a+w[j].s;if(k<A[r])A[r]=k;if(k+60<B[r])B[r]=k+60;}}}}
  for(int i=0;i<N;i++)S[(size_t)i*16+h-8]+=(A[i]-t)/360.;}
 FILE*f=fopen(v[5],"wb");fwrite(S,4,16*(size_t)N,f);return 0;}
