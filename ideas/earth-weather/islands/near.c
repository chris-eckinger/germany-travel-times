// near STATIONS CONN WALKS NODES OUT PART PARTS : from every node (a stop) the mean minutes to every other node over 21 departures from 6 to 20 h, looking 4 h ahead (later counts as 4 h).
// 3 min per change. Writes (from, to, minutes) as 3 floats for means under 150 minutes
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct{int t,f,g,d,a,k;}C;typedef struct{int f,g,s;}W;
void*rd(const char*p,size_t z,long*n){FILE*f=fopen(p,"rb");fseek(f,0,2);long s=ftell(f);rewind(f);void*b=malloc(s);if(fread(b,1,s,f)!=s)exit(1);*n=s/z;fclose(f);return b;}
int main(int c,char**v){int N=atoi(v[1]),P=atoi(v[6]),R=atoi(v[7]),T=0;long n,m,o;C*x=rd(v[2],sizeof(C),&n);W*w=rd(v[3],sizeof(W),&m);int*O=rd(v[4],4,&o);for(long i=0;i<n;i++)if(x[i].t>=T)T=x[i].t+1;
 int*of=calloc(N+2,4);for(long i=0;i<m;i++)of[w[i].f+1]++;for(int i=0;i<N;i++)of[i+1]+=of[i];int*A=malloc(4*N),*B=malloc(4*N),*on=calloc(T,4),run=0;double*S=malloc(8*o);char nm[500];snprintf(nm,500,"%s_%d",v[5],P);FILE*f=fopen(nm,"wb");
 for(int q=P;q<o;q+=R){memset(S,0,8*o);int s=O[q];for(int t=21600;t<72000;t+=2400){int e=t+14400;run++;for(int i=0;i<N;i++)A[i]=B[i]=e;A[s]=B[s]=t;for(int j=of[s];j<of[s+1];j++)A[w[j].g]=B[w[j].g]=t+w[j].s;
   long l=0,h=n;while(l<h){long k=(l+h)/2;if(x[k].d<t)l=k+1;else h=k;}
   for(long i=l;i<n&&x[i].d<e;i++){C*y=x+i;int g=y->g;if(on[y->t]!=run){if(!(y->k&1)||B[y->f]>y->d)continue;on[y->t]=run;}
    if((y->k&2)&&y->a<A[g]){A[g]=y->a;if(y->a+180<B[g])B[g]=y->a+180;for(int j=of[g];j<of[g+1];j++){int r=w[j].g,k=y->a+w[j].s;if(k<A[r])A[r]=k;if(k+60<B[r])B[r]=k+60;}}}
   for(int i=0;i<o;i++)S[i]+=(A[O[i]]-t)/1260.;}
  for(int i=0;i<o;i++)if(i!=q&&S[i]<150){float z[3]={q,i,S[i]};fwrite(z,4,3,f);}}
 return 0;}
