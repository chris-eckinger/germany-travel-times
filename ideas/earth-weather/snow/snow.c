// snow STATIONS CONN WALKS ORIGINS OUT PART PARTS OWN : the same day with every 20th, 10th, 4th and 2nd trip missing at random, two draws each, 21 departures from 6 to 20 h.
// With a tenth word "lines": all trips between the same two end stops, there and back, fail together for the whole day.
// The traveller knows what fails and takes the best way left. Two days in the timetable, limit 24 h; 3 min per change.
// Out: per origin and own station 9 numbers (minutes): mean on the normal day; its quickest-of-ten and slowest-of-ten departure (3rd and 19th of 21); mean with 5, 10, 25, 50% missing; the two draws at 10% apart; -1 = not always reached
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef struct{int t,f,g,d,a,k;}C;typedef struct{int f,g,s;}W;enum{K=9};
void*rd(const char*p,size_t z,long*n){FILE*f=fopen(p,"rb");fseek(f,0,2);long s=ftell(f);rewind(f);void*b=malloc(s);if(fread(b,1,s,f)!=s)exit(1);*n=s/z;fclose(f);return b;}
static int cmp(const void*a,const void*b){return *(int*)a-*(int*)b;}
int main(int c,char**v){int N=atoi(v[1]),own=atoi(v[8]);long n,m,o;C*x=rd(v[2],sizeof(C),&n);W*w=rd(v[3],sizeof(W),&m);int*O=rd(v[4],4,&o);int P=atoi(v[6]),R=atoi(v[7]),T=0;for(long i=0;i<n;i++)if(x[i].t>=T)T=x[i].t+1;
 int lines=c>9,*key=malloc(4L*T),*last=malloc(4L*T);memset(key,255,4L*T);for(long i=0;i<n;i++){if(key[x[i].t]<0)key[x[i].t]=x[i].f;last[x[i].t]=x[i].g;}
 for(int i=0;i<T;i++)if(lines){int a=key[i],b=last[i];key[i]=(a<b?a:b)*7+(a<b?b:a)*1009;}else key[i]=i;
 int*of=calloc(N+2,4);for(long i=0;i<m;i++)of[w[i].f+1]++;for(int i=0;i<N;i++)of[i+1]+=of[i];int*A=malloc(4*N),*B=malloc(4*N),*Z=malloc(4L*21*own);char*on=malloc(T);float*S=malloc(4L*K*own);char nm[500];snprintf(nm,500,"%s_%d",v[5],P);FILE*f=fopen(nm,"wb");
 static const double L[]={0,.05,.1,.25,.5};uint64_t seed=0x9E3779B97F4A7C15ull;
 for(int q=P;q<o;q+=R){memset(S,0,4L*K*own);int s=O[q];for(int e=0;e<9;e++){int lv=(e+1)/2;uint64_t cut=(uint64_t)(L[lv]*4294967296.0);
   for(int h=0;h<21;h++){int t=21600+2400*h,E=t+86400;for(int i=0;i<N;i++)A[i]=B[i]=E;memset(on,0,T);A[s]=B[s]=t;for(int j=of[s];j<of[s+1];j++)A[w[j].g]=B[w[j].g]=t+w[j].s;
    long l=0,u=n;while(l<u){long k=(l+u)/2;if(x[k].d<t)l=k+1;else u=k;}
    for(long i=l;i<n&&x[i].d<E;i++){C*y=x+i;int g=y->g;if(!on[y->t]){if(!(y->k&1)||B[y->f]>y->d)continue;
       if(lv){uint64_t z=((uint64_t)(uint32_t)key[y->t]*131+e*7919+1)*seed;z^=z>>31;z*=0xBF58476D1CE4E5B9ull;z^=z>>29;if((z>>32)<cut){on[y->t]=2;}else on[y->t]=1;}else on[y->t]=1;}
     if(on[y->t]==2)continue;
     if((y->k&2)&&y->a<A[g]){A[g]=y->a;if(y->a+180<B[g])B[g]=y->a+180;for(int j=of[g];j<of[g+1];j++){int r=w[j].g,k=y->a+w[j].s;if(k<A[r])A[r]=k;if(k+60<B[r])B[r]=k+60;}}}
    for(int i=0;i<own;i++){int z=A[i]<E?A[i]-t:-1;if(!e)Z[21L*i+h]=z;float*p=S+(long)K*i;int k=e?3+(e-1)/2:0;double d=z/60./21/(e?2:1);if(z<0)p[k]=-1e9;else p[k]+=d;
      if(e==3||e==4){if(z<0)p[7+e-3]=-1e9;else p[7+e-3]+=z/60./21;}}}
   if(!e)for(int i=0;i<own;i++){int*z=Z+21L*i;qsort(z,21,4,cmp);S[(long)K*i+1]=z[2]/60.;S[(long)K*i+2]=z[18]/60.;}}
  for(long i=0;i<(long)K*own;i++)if(S[i]<0)S[i]=-1;fwrite(S,4L*K,own,f);}return 0;}
