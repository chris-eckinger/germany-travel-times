// wait STATIONS CONN WALKS ORIGINS OUT PART PARTS OWN : how far does one get if no wait at a change may last longer than W minutes?
// One may leave the first stop with any departure from 8:00 to 9:00. A change needs 3 minutes, after a walk 1; W counts what comes on top. End 12 h after 8:00.
// Keeps for every station all minutes at which somebody is ready there (one bit each), because with limited waiting a later arrival can be the better one.
// Out: per origin, W and own station the first arrival in minutes after 8:00, -1 never
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef struct{int t,f,g,d,a,k;}C;typedef struct{int f,g,s;}W;enum{T0=28800,M=720,Q=13};
void*rd(const char*p,size_t z,long*n){FILE*f=fopen(p,"rb");fseek(f,0,2);long s=ftell(f);rewind(f);void*b=malloc(s);if(fread(b,1,s,f)!=s)exit(1);*n=s/z;fclose(f);return b;}
int main(int c,char**v){int N=atoi(v[1]),own=atoi(v[8]);long n,m,o;C*x=rd(v[2],sizeof(C),&n);W*w=rd(v[3],sizeof(W),&m);int*O=rd(v[4],4,&o);int P=atoi(v[6]),R=atoi(v[7]),T=0;for(long i=0;i<n;i++)if(x[i].t>=T)T=x[i].t+1;
 int*of=calloc(N+2,4);for(long i=0;i<m;i++)of[w[i].f+1]++;for(int i=0;i<N;i++)of[i+1]+=of[i];uint64_t*b=malloc(8L*Q*N);char*on=malloc(T);int*A=malloc(4*N);char nm[500];snprintf(nm,500,"%s_%d",v[5],P);FILE*f=fopen(nm,"wb");
 static const int L[]={0,1,2,3,5,7,10,15,20,30,45,63,9999};long l=0,h=n;while(l<h){long k=(l+h)/2;if(x[k].d<T0)l=k+1;else h=k;}
 #define SET(s,t) {int u_=((t)-T0+59)/60;if(u_<M)b[(long)(s)*Q+(u_>>6)]|=1ull<<(u_&63);}
 for(int q=P;q<o;q+=R)for(int e=0;e<13;e++){int s=O[q],X=L[e];memset(b,0,8L*Q*N);memset(on,0,T);for(int i=0;i<N;i++)A[i]=1<<30;A[s]=T0;
  for(int u=0;u<=60;u++){b[(long)s*Q+(u>>6)]|=1ull<<(u&63);for(int j=of[s];j<of[s+1];j++)SET(w[j].g,T0+u*60+w[j].s);}for(int j=of[s];j<of[s+1];j++)A[w[j].g]=T0+w[j].s;
  for(long i=l;i<n&&x[i].d<T0+M*60;i++){C*y=x+i;if(!on[y->t]){if(!(y->k&1)||A[y->f]>y->d)continue;int u=(y->d-T0)/60,k=u>>6,r=u&63;uint64_t*p=b+(long)y->f*Q;
     if(X<64){uint64_t z=p[k]<<(63-r);if(r<63&&k)z|=p[k-1]>>(r+1);if(!(z>>(63-X)))continue;}
     else{uint64_t z=p[k]<<(63-r);while(!z&&k)z=p[--k];if(!z)continue;}
     on[y->t]=1;}
   if((y->k&2)&&y->a<T0+M*60){int g=y->g;if(y->a<A[g])A[g]=y->a;SET(g,y->a+180);for(int j=of[g];j<of[g+1];j++){int r=w[j].g,a=y->a+w[j].s;if(a<A[r])A[r]=a;SET(r,a+60);}}}
  for(int i=0;i<own;i++){int16_t z=A[i]<T0+M*60?(A[i]-T0)/60:-1;fwrite(&z,2,1,f);}}
 return 0;}
