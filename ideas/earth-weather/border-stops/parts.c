// obs STATIONS CONN WALKS ORIGINS OUT PART PARTS OWN REGIONS : per origin and own station the mean over 21 departures (6 to 20 h) of the minutes to the station,
// and of the minutes to it by a ride that comes in from another region (what the page knows after the shared table); 3 min per change; -1 where one departure does not get there within 12 h
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct{int t,f,g,d,a,k;}C;typedef struct{int f,g,s;}W;
void*rd(const char*p,size_t z,long*n){FILE*f=fopen(p,"rb");fseek(f,0,2);long s=ftell(f);rewind(f);void*b=malloc(s);if(fread(b,1,s,f)!=s)exit(1);*n=s/z;fclose(f);return b;}
int main(int c,char**v){int N=atoi(v[1]),own=atoi(v[8]);long n,m,o,z;C*x=rd(v[2],sizeof(C),&n);W*w=rd(v[3],sizeof(W),&m);int*O=rd(v[4],4,&o);unsigned char*G=rd(v[9],1,&z);int P=atoi(v[6]),R=atoi(v[7]),T=0;for(long i=0;i<n;i++)if(x[i].t>=T)T=x[i].t+1;
 int*of=calloc(N+2,4);for(long i=0;i<m;i++)of[w[i].f+1]++;for(int i=0;i<N;i++)of[i+1]+=of[i];int*A=malloc(4*N),*B=malloc(4*N),*X=malloc(4*N);char*on=malloc(T);float*S=malloc(32L*own);char nm[500];snprintf(nm,500,"%s_%d",v[5],P);FILE*f=fopen(nm,"wb");
 for(int q=P;q<o;q+=R){memset(S,0,32L*own);int s=O[q];for(int t=21600;t<72000;t+=2400){int e=t+86400;for(int i=0;i<N;i++)A[i]=B[i]=X[i]=e;memset(on,0,T);A[s]=B[s]=t;for(int j=of[s];j<of[s+1];j++)A[w[j].g]=B[w[j].g]=t+w[j].s;
   long l=0,h=n;while(l<h){long k=(l+h)/2;if(x[k].d<t)l=k+1;else h=k;}
   for(long i=l;i<n&&x[i].d<e;i++){C*y=x+i;int g=y->g;if(!on[y->t]){if(!(y->k&1)||B[y->f]>y->d)continue;on[y->t]=1;}if(G[g]!=G[y->f]&&y->a<X[g])X[g]=y->a;
    if((y->k&2)&&y->a<A[g]){A[g]=y->a;if(y->a+180<B[g])B[g]=y->a+180;for(int j=of[g];j<of[g+1];j++){int r=w[j].g,k=y->a+w[j].s;if(k<A[r])A[r]=k;if(k+60<B[r])B[r]=k+60;}}}
   int p=t<36000?1:t<57600?2:3,z[4]={21,6,9,6};for(int i=0;i<own;i++)for(int h=0;h<2;h++)for(int k=0;k<=p;k+=p){float*q=S+8L*i+2*k+h;int v=h?X[i]:A[i];if(v>=e||*q<0)*q=-1;else *q+=(v-t)/60.f/z[k];}}
  fwrite(S,32,own,f);}return 0;}
