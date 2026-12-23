// csa STATIONS CONN WALKS ORIGINS OUT : mean minutes (leaving every 20 min, 6 to 20 h, waiting included) from every origin to every station; 3 min per change
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct{int t,f,g,d,a,k;}C; typedef struct{int f,g,s;}W;
void*rd(const char*p,size_t z,long*n){FILE*f=fopen(p,"rb");fseek(f,0,2);long s=ftell(f);rewind(f);void*b=malloc(s);if(fread(b,1,s,f)!=s)exit(1);*n=s/z;fclose(f);return b;}
int main(int c,char**v){int N=atoi(v[1]);long n,m,o;C*x=rd(v[2],sizeof(C),&n);W*w=rd(v[3],sizeof(W),&m);int*O=rd(v[4],4,&o);int T=0;for(long i=0;i<n;i++)if(x[i].t>=T)T=x[i].t+1;
 int*of=calloc(N+2,4);for(long i=0;i<m;i++)of[w[i].f+1]++;for(int i=0;i<N;i++)of[i+1]+=of[i];int*A=malloc(4*N),*B=malloc(4*N);char*on=malloc(T);float*S=calloc(N,4);FILE*f=fopen(v[5],"wb");
 for(int q=0;q<o;q++){memset(S,0,4*N);int cnt=0;for(int t=21600;t<72000;t+=1200,cnt++){int e=t+43200;for(int i=0;i<N;i++)A[i]=B[i]=e;memset(on,0,T);A[O[q]]=B[O[q]]=t;for(int j=of[O[q]];j<of[O[q]+1];j++){A[w[j].g]=B[w[j].g]=t+w[j].s;}
   long l=0,h=n;while(l<h){long k=(l+h)/2;if(x[k].d<t)l=k+1;else h=k;}
   for(long i=l;i<n&&x[i].d<e;i++){C*y=x+i;if(!on[y->t]){if(!(y->k&1)||B[y->f]>y->d)continue;on[y->t]=1;}if((y->k&2)&&y->a<A[y->g]){int g=y->g;A[g]=y->a;if(y->a+180<B[g])B[g]=y->a+180;for(int j=of[g];j<of[g+1];j++){int z=y->a+w[j].s;if(z<A[w[j].g])A[w[j].g]=z;if(z+60<B[w[j].g])B[w[j].g]=z+60;}}}
   for(int i=0;i<N;i++)S[i]+=(A[i]-t)/60.f;}
  for(int i=0;i<N;i++)S[i]/=cnt;fwrite(S,4,N,f);}return 0;}
