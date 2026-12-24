// rides STATIONS CONN WALKS STARTS GOALS OUT CLOCK PART PARTS : from each start at CLOCK (minutes) the earliest arrival at each goal with at most 1,2..R vehicles, within 24 h. 3 min per change.
// Writes per start and goal R minutes (int32, 9999 = not reached)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define R 10
typedef struct{int t,f,g,d,a,k;}C;typedef struct{int f,g,s;}W;
void*rd(const char*p,size_t z,long*n){FILE*f=fopen(p,"rb");fseek(f,0,2);long s=ftell(f);rewind(f);void*b=malloc(s);if(fread(b,1,s,f)!=s)exit(1);*n=s/z;fclose(f);return b;}
int**lists(int*q){int**l=malloc(8*q[0]),*p=q+1;for(int i=0;i<q[0];i++){l[i]=p;p+=1+2*p[0];}return l;}
int main(int c,char**v){int N=atoi(v[1]),t=atoi(v[7])*60,P=atoi(v[8]),Q=atoi(v[9]),T=0;long n,m,o;C*x=rd(v[2],sizeof(C),&n);W*w=rd(v[3],sizeof(W),&m);int*s=rd(v[4],4,&o),*g=rd(v[5],4,&o),**SL=lists(s),**GL=lists(g),e=t+86400;
 for(long i=0;i<n;i++)if(x[i].t>=T)T=x[i].t+1;int*of=calloc(N+2,4);for(long i=0;i<m;i++)of[w[i].f+1]++;for(int i=0;i<N;i++)of[i+1]+=of[i];
 int*A=malloc(4*N),*B=malloc(4*N),*B0=malloc(4*N),*on=calloc(T,4),run=0;char nm[500];snprintf(nm,500,"%s_%d",v[6],P);FILE*f=fopen(nm,"wb");int*out=malloc(4*R*g[0]);
 long l=0,h=n;while(l<h){long k=(l+h)/2;if(x[k].d<t)l=k+1;else h=k;}
 for(int q=P;q<s[0];q+=Q){for(int i=0;i<N;i++)A[i]=B[i]=e;for(int j=0;j<SL[q][0];j++){int z=SL[q][1+2*j],k=t+SL[q][2+2*j];if(k<B[z])B[z]=k;}
  for(int r=0;r<R;r++){run++;memcpy(B0,B,4*N);
   for(long i=l;i<n&&x[i].d<e;i++){C*y=x+i;int u=y->g;if(on[y->t]!=run){if(!(y->k&1)||B0[y->f]>y->d)continue;on[y->t]=run;}
    if((y->k&2)&&y->a<A[u]){A[u]=y->a;if(y->a+180<B[u])B[u]=y->a+180;for(int j=of[u];j<of[u+1];j++){int z=w[j].g,k=y->a+w[j].s+60;if(k<B[z])B[z]=k;}}}
   for(int i=0;i<g[0];i++){int b=1<<30;for(int j=0;j<GL[i][0];j++){int k=A[GL[i][1+2*j]];if(k<e&&k+GL[i][2+2*j]<b)b=k+GL[i][2+2*j];}out[i*R+r]=b==1<<30?9999:(b-t)/60;}}
  fwrite(out,4,R*g[0],f);}
 return 0;}
