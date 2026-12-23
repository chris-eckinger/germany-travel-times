// day STATIONS CONN WALKS ORIGINS OUT PART PARTS LEAVE HOME : seconds at every station between the first arrival (leaving at LEAVE) and the last departure that is home by HOME; 3 min per change
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct{int t,f,g,d,a,k;}C;typedef struct{int f,g,s;}W;
void*rd(const char*p,size_t z,long*n){FILE*f=fopen(p,"rb");fseek(f,0,2);long s=ftell(f);rewind(f);void*b=malloc(s);if(fread(b,1,s,f)!=s)exit(1);*n=s/z;fclose(f);return b;}
C*x;int ca(const void*p,const void*q){int a=x[*(int*)p].a,b=x[*(int*)q].a;return a>b?-1:a<b?1:*(int*)q-*(int*)p;}
int main(int c,char**v){int N=atoi(v[1]);long n,m,o;x=rd(v[2],sizeof(C),&n);W*w=rd(v[3],sizeof(W),&m);int*O=rd(v[4],4,&o);int P=atoi(v[6]),R=atoi(v[7]),t0=atoi(v[8]),e=atoi(v[9]),T=0;for(long i=0;i<n;i++)if(x[i].t>=T)T=x[i].t+1;
 int*of=calloc(N+2,4);for(long i=0;i<m;i++)of[w[i].f+1]++;for(int i=0;i<N;i++)of[i+1]+=of[i];int*A=malloc(4*N),*B=malloc(4*N),*D=malloc(4*N),*E=malloc(4*N),*h=malloc(4*N);char*on=malloc(T);
 int*id=malloc(4*n);long q=0;for(long i=0;i<n;i++)if(x[i].d>=t0&&x[i].a<=e)id[q++]=i;int*fw=malloc(4*q);memcpy(fw,id,4*q);qsort(id,q,4,ca);char nm[500];snprintf(nm,500,"%s_%d",v[5],P);FILE*f=fopen(nm,"wb");
 for(int z=P;z<o;z+=R){int s=O[z];for(int i=0;i<N;i++){A[i]=B[i]=1<<29;D[i]=E[i]=-1;}memset(on,0,T);A[s]=B[s]=t0;for(int j=of[s];j<of[s+1];j++)A[w[j].g]=B[w[j].g]=t0+w[j].s;
  for(long r=0;r<q;r++){C*y=x+fw[r];if(!on[y->t]){if(!(y->k&1)||B[y->f]>y->d)continue;on[y->t]=1;}if((y->k&2)&&y->a<A[y->g]){int g=y->g;A[g]=y->a;if(y->a+180<B[g])B[g]=y->a+180;for(int j=of[g];j<of[g+1];j++){int k=y->a+w[j].s;if(k<A[w[j].g])A[w[j].g]=k;if(k+60<B[w[j].g])B[w[j].g]=k+60;}}}
  /* backwards: E = latest moment one may arrive at a stop by vehicle and still get home; D = latest departure */
  memset(on,0,T);D[s]=E[s]=e;for(int j=of[s];j<of[s+1];j++){int g=w[j].g;D[g]=E[g]=e-w[j].s;}
  for(long r=0;r<q;r++){C*y=x+id[r];if(!on[y->t]){if(!(y->k&2)||E[y->g]<y->a)continue;on[y->t]=1;}if((y->k&1)&&y->d>D[y->f]){int g=y->f;D[g]=y->d;if(y->d-180>E[g])E[g]=y->d-180;for(int j=of[g];j<of[g+1];j++){int u=w[j].g,k=y->d-w[j].s;if(k>D[u])D[u]=k;if(k-60>E[u])E[u]=k-60;}}}
  for(int i=0;i<N;i++)h[i]=D[i]>=0&&A[i]<1<<29?D[i]-A[i]:-86400;fwrite(h,4,N,f);}return 0;}
