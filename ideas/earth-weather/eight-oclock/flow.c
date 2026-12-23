// flow STATIONS CONN WALKS ORIGIN LEAVE OUT : quickest trips from one stop at one minute, with the way: per stop arrival, kind (0 none, 1 ride, 2 walk), stop before / connection got off, connection got on
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
typedef struct{int t,f,g,d,a,k;}C;typedef struct{int f,g,s;}W;typedef struct{int a,kind,x,y;}R;
void*rd(const char*p,size_t z,long*n){FILE*f=fopen(p,"rb");fseek(f,0,2);long s=ftell(f);rewind(f);void*b=malloc(s);if(fread(b,1,s,f)!=s)exit(1);*n=s/z;fclose(f);return b;}
int main(int c,char**v){int N=atoi(v[1]);long n,m;C*x=rd(v[2],sizeof(C),&n);W*w=rd(v[3],sizeof(W),&m);int s=atoi(v[4]),t0=atoi(v[5]),T=0;for(long i=0;i<n;i++)if(x[i].t>=T)T=x[i].t+1;
 int*of=calloc(N+2,4);for(long i=0;i<m;i++)of[w[i].f+1]++;for(int i=0;i<N;i++)of[i+1]+=of[i];int*B=malloc(4*N),*on=malloc(4*(size_t)T);R*r=calloc(N,sizeof(R));for(int i=0;i<N;i++)B[i]=r[i].a=1<<29;memset(on,-1,4*(size_t)T);
 clock_t q=clock();r[s].a=B[s]=t0;for(int j=of[s];j<of[s+1];j++){int g=w[j].g;r[g]=(R){t0+w[j].s,2,s,0};B[g]=t0+w[j].s;}
 for(long i=0;i<n;i++){C*y=x+i;if(y->d<t0)continue;if(on[y->t]<0){if(!(y->k&1)||B[y->f]>y->d)continue;on[y->t]=i;}int g=y->g;if((y->k&2)&&y->a<r[g].a){r[g]=(R){y->a,1,(int)i,on[y->t]};if(y->a+180<B[g])B[g]=y->a+180;for(int j=of[g];j<of[g+1];j++){int h=w[j].g,k=y->a+w[j].s;if(k<r[h].a)r[h]=(R){k,2,g,0};if(k+60<B[h])B[h]=k+60;}}}
 fprintf(stderr,"search with the way: %.2f s\n",(double)(clock()-q)/CLOCKS_PER_SEC);FILE*f=fopen(v[6],"wb");fwrite(r,sizeof(R),N,f);fclose(f);return 0;}
