// reach sketch K TMAXmin SEED out : one backward pass over the day; reach exact stations.txt : exact, one search per station and start time
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <time.h>
#define L 8
#define CH 8              // two minutes to change, in units of 15 s
typedef struct{float r;uint32_t v;}E;   // rank; station (18 bits) and arrival (14 bits)
#define AR(e) ((e).v&16383)
#define ID(e) ((e).v>>14)
typedef struct{int t,pos,a,b,dep,arr,in,out;}H;
static double now(){struct timespec s;clock_gettime(CLOCK_MONOTONIC,&s);return s.tv_sec+s.tv_nsec*1e-9;}
static void*rd(const char*f,long*n){FILE*p=fopen(f,"rb");fseek(p,0,2);*n=ftell(p);rewind(p);void*b=malloc(*n);if(fread(b,1,*n,p)!=*n)exit(1);fclose(p);return b;}
static H*h;static long nh;static int N,NT,K,TM;static int*fo,*ft;static float*w;static float*rk;static long over;
typedef struct{int ref;int pad;uint8_t n[256];E e[];}S;
static size_t SZ;static S**pool;static long np_,cp,made;
static S*get(){S*s;if(np_)s=pool[--np_];else{s=malloc(SZ);made++;}s->ref=1;memset(s->n,0,K);return s;}
static void put(S*s){if(--s->ref)return;if(np_==cp){cp=cp?2*cp:1024;pool=realloc(pool,cp*sizeof*pool);}pool[np_++]=s;}
static inline void add(S*s,int k,float r,uint32_t v){E*e=s->e+(long)k*L;int n=s->n[k],a=v&16383,i=0;while(i<n&&AR(e[i])<=a){if(e[i].r<=r)return;i++;}   // something as early and smaller is there
  int i0=i;if(i&&AR(e[i-1])==a)i0=i-1;int j=i;while(j<n&&e[j].r>=r)j++;   // later and not smaller: out
  if(i0==j&&n==L){over++;if(i0==0){return;}memmove(e,e+1,(i0-1)*sizeof(E));e[i0-1]=(E){r,v};return;}
  memmove(e+i0+1,e+j,(n-j)*sizeof(E));e[i0]=(E){r,v};s->n[k]=n-(j-i0)+1;}
static void item(S*s,int st,int t){if(w[st]<=0)return;for(int k=0;k<K;k++)add(s,k,rk[(long)st*K+k],(uint32_t)st<<14|t);}
static inline void merge(S*d,const S*s,int lim){for(int k=0;k<K;k++){const E*e=s->e+(long)k*L;int n=s->n[k];
  E*x=d->e+(long)k*L;int m=d->n[k];while(m&&AR(x[m-1])>lim)m--;d->n[k]=m;if(m==0){while(n&&AR(e[n-1])>lim)n--;memcpy(x,e,n*sizeof(E));d->n[k]=n;continue;}
  if(m==n&&!memcmp(x,e,n*sizeof(E)))continue;for(int i=0;i<n&&AR(e[i])<=lim;i++)add(d,k,e[i].r,e[i].v);}}
typedef struct{uint32_t v;float r;int k;}Q;static int cq(const void*a,const void*b){const Q*x=a,*y=b;int d=(int)(x->v&16383)-(int)(y->v&16383);return d?d:(x->v>y->v)-(x->v<y->v);}
static void est(S*s,int t,const int*T,int nT,float*hip,float*bas){static Q q[256*L];int n=0;double M[256],sum=0;for(int k=0;k<K;k++){M[k]=1e30;for(int i=0;i<s->n[k];i++)q[n++]=(Q){s->e[(long)k*L+i].v,s->e[(long)k*L+i].r,k};}
  qsort(q,n,sizeof(Q),cq);double tot=0;int i=0;for(int j=0;j<nT;j++){int D=t+T[j]*4;while(i<n&&(int)(q[i].v&16383)<=D){int z=i;while(z<n&&q[z].v==q[i].v)z++;int st=q[i].v>>14;sum=0;for(int k=0;k<K;k++)sum+=M[k];double p=sum*w[st]>50?1:-expm1(-sum*w[st]);tot+=w[st]/p;for(;i<z;i++)M[q[i].k]=q[i].r;}
   hip[j]=tot;sum=0;for(int k=0;k<K;k++)sum+=M[k];bas[j]=sum>1e20?0:(K-1)/sum;}}
static int*by;static int cd(const void*a,const void*b){const H*x=h+*(int*)a,*y=h+*(int*)b;return x->dep!=y->dep?x->dep-y->dep:x->pos-y->pos;}
int main(int c,char**v){long n;h=rd("hops.bin",&n);nh=n/sizeof(H);w=rd("weight.bin",&n);N=n/4;fo=rd("foff.bin",&n);ft=rd("foot.bin",&n);NT=0;for(long i=0;i<nh;i++)if(h[i].t>=NT)NT=h[i].t+1;
 const int BU[4]={30,45,60,90};
 if(!strcmp(v[1],"sketch")){K=atoi(v[2]);TM=atoi(v[3])*4;srand48(atoi(v[4]));SZ=sizeof(S)+(size_t)K*L*sizeof(E);rk=malloc((long)N*K*4);for(long i=0;i<N;i++)for(int k=0;k<K;k++)rk[i*K+k]=w[i]>0?-log(1-drand48())/w[i]:1e30;
  FILE*o=fopen(v[5],"wb");double t0=now();int MX=0;for(long i=0;i<nh;i++)if(h[i].arr>MX)MX=h[i].arr;MX+=10;
  // events per time: departures and arrivals (index*2+arrival), within a time by position from the back, arrival before departure
  int*cn=calloc(MX+2,4);for(long i=0;i<nh;i++){cn[h[i].dep+1]++;cn[h[i].arr+1]++;}for(int i=0;i<=MX;i++)cn[i+1]+=cn[i];uint32_t*ev=malloc(2*nh*4);int*q=malloc((MX+2)*4);memcpy(q,cn,(MX+2)*4);
  // writing in order of (position descending) by going through each trip backwards
  for(long i=nh-1;i>=0;i--){ev[q[h[i].arr]++]=i*2+1;ev[q[h[i].dep]++]=i*2;}
  S**X=calloc(NT,sizeof(S*)),**ST=calloc(N,sizeof(S*));typedef struct{S*s;int st,nx;}P;P*pp=malloc(80000000l*sizeof(P));long np=0;int*pf=malloc((MX+2)*4);memset(pf,-1,(MX+2)*4);int fr=-1;long merges=0;
  for(int t=MX;t>=0;t--){
   for(int p=pf[t];p>=0;){int nx=pp[p].nx;S**d=&ST[pp[p].st];if(!*d)*d=get();merge(*d,pp[p].s,t+TM);merges++;put(pp[p].s);pp[p].nx=fr;fr=p;p=nx;}
   for(int i=cn[t];i<cn[t+1];i++){H*x=h+(ev[i]>>1);S**y=&X[x->t];
    if(ev[i]&1){if(!*y)*y=get();if(!x->out)continue;item(*y,x->b,t);for(int j=fo[x->b];j<fo[x->b+1];j++)item(*y,ft[2*j],t+ft[2*j+1]);if(ST[x->b]){merge(*y,ST[x->b],t+TM);merges++;}}
    else{if(x->in&&*y){S*z=get();merge(z,*y,t+TM);merges++;for(int j=fo[x->a]-1;j<fo[x->a+1];j++){int st=j<fo[x->a]?x->a:ft[2*j],g=t-CH-(j<fo[x->a]?0:ft[2*j+1]);if(g<0)continue;int p;if(fr>=0){p=fr;fr=pp[p].nx;}else p=np++;pp[p]=(P){z,st,pf[g]};pf[g]=p;z->ref++;}put(z);}
     if(x->pos==0&&*y){put(*y);*y=0;}}}
   if(t>=6*240&&t<=21*240&&t%240==0){float A[8];S*z=get();for(int i=0;i<N;i++){memset(z->n,0,K);if(ST[i])merge(z,ST[i],t+TM);item(z,i,t);for(int j=fo[i];j<fo[i+1];j++)item(z,ft[2*j],t+ft[2*j+1]);est(z,t,BU,4,A,A+4);fwrite(A,4,8,o);}put(z);}
  }
  fprintf(stderr,"sketch K %d: %.0f s with estimates at 16 hours, %ld merges, %ld sketches, lists cut %ld\n",K,now()-t0,merges,made,over);
 }else{ // exact; all given stations at hours 21..6
  by=malloc(nh*4);int*of=calloc(N+2,4);for(long i=0;i<nh;i++)of[h[i].a+1]++;for(int i=0;i<N;i++)of[i+1]+=of[i];int*q=malloc((N+1)*4);memcpy(q,of,(N+1)*4);for(long i=0;i<nh;i++)by[q[h[i].a]++]=i;for(int i=0;i<N;i++)qsort(by+of[i],of[i+1]-of[i],4,cd);
  int R=90*4;int*V=malloc(N*4),*B=malloc(N*4),*tp=malloc(NT*4),*se=malloc(N*4),*tl=malloc(NT*4);memset(V,127,N*4);memset(B,127,N*4);memset(tp,127,NT*4);typedef struct{int s,n;}Z;Z*z=malloc(20000000*sizeof(Z));int hd[400];FILE*f=fopen(v[2],"r"),*o=fopen(v[3],"wb");int lim=atoi(v[4]);R=lim*4;int st;double t0=now();long cnt=0;
  while(fscanf(f,"%d",&st)==1)for(int hr=c>5?0:21,sp=c>5?atoi(v[5])*4:0;c>5?6*240+hr*sp<21*240:hr>=6;hr+=c>5?1:-1){int t=c>5?6*240+hr*sp:hr*240,D=t+R,nz=0,ns=0,nt=0;memset(hd,-1,sizeof hd);
#define RD(u,x) if((x)<=D&&(x)<B[u]){if(B[u]>1e9&&V[u]>1e9)se[ns++]=u;B[u]=x;z[nz]=(Z){u,hd[(x)-t]};hd[(x)-t]=nz++;}
#define VI(u,x) if((x)<=D&&(x)<V[u]){if(B[u]>1e9&&V[u]>1e9)se[ns++]=u;V[u]=x;}
   VI(st,t)RD(st,t)for(int j=fo[st];j<fo[st+1];j++){int u=ft[2*j],x=t+ft[2*j+1];VI(u,x)RD(u,x)}
   for(int g=0;g<=R;g++)for(int p=hd[g];p>=0;p=hd[g]){hd[g]=z[p].n;int u=z[p].s;if(B[u]!=t+g)continue;int lo=of[u],hi=of[u+1],T=t+g+CH;while(lo<hi){int m=(lo+hi)/2;if(h[by[m]].dep<T)lo=m+1;else hi=m;}
     for(;lo<of[u+1]&&h[by[lo]].dep<=D;lo++){long i=by[lo];int tr=h[i].t,ps=h[i].pos;if(!h[i].in||tp[tr]<=ps)continue;int en=tp[tr];if(en>1e9)tl[nt++]=tr;tp[tr]=ps;for(;i<nh&&h[i].t==tr&&h[i].pos<en&&h[i].arr<=D;i++)if(h[i].out){int b=h[i].b,a=h[i].arr;VI(b,a)RD(b,a)for(int j=fo[b];j<fo[b+1];j++){int y=ft[2*j],x=a+ft[2*j+1];VI(y,x)RD(y,x)}}}}
   float A[4]={0};double G[4]={0};for(int i=0;i<ns;i++){int u=se[i];for(int j=0;j<4;j++)if(V[u]<=t+BU[j]*4)G[j]+=w[u];V[u]=B[u]=0x7f7f7f7f;}for(int i=0;i<nt;i++)tp[tl[i]]=0x7f7f7f7f;for(int j=0;j<4;j++)A[j]=G[j];fwrite(A,4,4,o);cnt++;}
  fprintf(stderr,"exact, up to %d min: %ld searches, %.2f ms each\n",lim,cnt,(now()-t0)*1000/cnt);}
}
