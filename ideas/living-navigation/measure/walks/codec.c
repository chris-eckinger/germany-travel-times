// walks of the tiles: encoder and decoder, one source for both so that they cannot drift apart. codec IN [round]
#ifdef WASM
typedef __UINT8_TYPE__ uint8_t;typedef __UINT16_TYPE__ uint16_t;typedef __UINT32_TYPE__ uint32_t;typedef __UINT64_TYPE__ uint64_t;
#define sqrt __builtin_sqrt
#define floor __builtin_floor
#define abs __builtin_abs
#define memcpy __builtin_memcpy
#define M_PI 3.14159265358979323846
#define __thread
#define LIB
#else
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <time.h>
#endif
typedef uint8_t u8;typedef uint16_t u16;typedef uint32_t u32;typedef uint64_t u64;
enum{MAXC=160,BACK=64};
// ---- coder: yes/no questions with learned odds (as in LZMA), and numbers in Rice codes in a stream of their own
typedef struct{int dec;u8*a,*b,*a0,*b0;u32 range,code;u64 low;u8 cache;long csz;u64 bits;int nb;}IO;
static void shl(IO*o){if((u32)o->low<0xFF000000u||(o->low>>32)){u8 t=o->cache;do{*o->a++=t+(u8)(o->low>>32);t=0xFF;}while(--o->csz);o->cache=(u8)(o->low>>24);}o->csz++;o->low=(o->low&0x00FFFFFF)<<8;}
static inline int ask(IO*o,u16*p,int bit){u32 bound=(o->range>>12)**p;
 if(o->dec){if(o->code<bound){o->range=bound;*p+=(4096-*p)>>5;bit=0;}else{o->range-=bound;o->code-=bound;*p-=*p>>5;bit=1;}while(o->range<(1u<<24)){o->range<<=8;o->code=o->code<<8|*o->a++;}}
 else{if(!bit){o->range=bound;*p+=(4096-*p)>>5;}else{o->low+=bound;o->range-=bound;*p-=*p>>5;}while(o->range<(1u<<24)){o->range<<=8;shl(o);}}return bit;}
static inline void putb(IO*o,u32 v,int n){if(!n)return;o->bits|=(u64)v<<o->nb;o->nb+=n;while(o->nb>=8){*o->b++=o->bits;o->bits>>=8;o->nb-=8;}}
static inline void fill(IO*o){if(o->nb<=32){u32 w;memcpy(&w,o->b,4);o->bits|=(u64)w<<o->nb;o->b+=4;o->nb+=32;}}
static inline u32 getb(IO*o,int n){fill(o);u32 v=o->bits&((1ull<<n)-1);o->bits>>=n;o->nb-=n;return v;}
typedef struct{u32 A,N;}Rice;
static inline int rice(IO*o,Rice*r,int v){int k=0;while((r->N<<k)<r->A&&k<17)k++;u32 z;
 if(o->dec){fill(o);u32 w=~(u32)o->bits;int q=w?__builtin_ctz(w):32;if(q>=20){o->bits>>=20;o->nb-=20;z=getb(o,20);}else{o->bits>>=q+1;o->nb-=q+1;z=q<<k;if(k)z|=getb(o,k);}v=(z>>1)^-(int)(z&1);}
 else{z=v<0?-2*v-1:2*v;u32 q=z>>k;if(q>=20){putb(o,(1u<<20)-1,20);putb(o,z,20);}else{putb(o,(1u<<q)-1,q);putb(o,0,1);putb(o,z&((1u<<k)-1),k);}}
 r->A+=z;if(++r->N==128){r->A>>=1;r->N>>=1;}return v;}
// ---- one part
typedef struct{int n;const int*la,*lo;int*off,*st,*se;float*di;}Set;   // di: straight metres to the station, kept for the prediction
static const int*sla,*slo;static double SLOPE=.85;static int ROUND=1;
typedef struct{u16 fl[4][12][6];Rice res[10][3],cnt,nw,far;}Model;
static void init(Model*m){for(u16*p=(u16*)m->fl;p<(u16*)(m->fl+4);p++)*p=2048;Rice*r=&m->res[0][0];for(int i=0;i<33;i++)r[i]=(Rice){400,4};}
static const u8 MAG[256]={0,0,1,1,2,2,2,3,3,3,3,3};static u8 mg(double m){return m<2?0:m<4?1:m<7?2:m<12?3:m<20?4:m<35?5:m<60?6:m<110?7:m<200?8:9;}
// one tile t of set T; its references: nn tiles (set, number), nearest first
typedef struct{Set*s;int t;double d2;}Ref;
static void tile(IO*o,Model*M,Set*T,int t,Ref*R,int nn,double kx,double ky){
 int cs[MAXC],cn[MAXC],near[MAXC],m=0;double cp[MAXC],ct[MAXC];float cd[MAXC];int la=T->la[t],lo=T->lo[t];
 for(int k=0;k<nn;k++){Set*s=R[k].s;int j=R[k].t;double w=1/(R[k].d2+1e4);w*=w*1e8;
  for(int e=s->off[j];e<s->off[j+1];e++){int q=s->st[e],g=0;while(g<m&&cs[g]!=q)g++;
   if(g==m){if(m==MAXC)continue;cs[m]=q;cn[m]=0;near[m]=k==0;cp[m]=ct[m]=0;double a=(sla[q]-la)*kx,b=(slo[q]-lo)*ky;cd[m++]=(float)sqrt(a*a+b*b);}
   cn[g]++;cp[g]+=w*(s->se[e]+SLOPE*((double)cd[g]-s->di[e]));ct[g]+=w;}}
 int ord[MAXC];for(int g=0;g<m;g++){cp[g]/=ct[g];if(cp[g]<0)cp[g]=0;int b=g;while(b&&cp[ord[b-1]]>cp[g]){ord[b]=ord[b-1];b--;}ord[b]=g;}
 int first=T->off[t],n=o->dec?0:T->off[t+1]-first,at=first,found=0;u8 used[MAXC]={0};
 int fs[MAXC],ft[MAXC];float fd[MAXC];double ex[MAXC],ey[MAXC],ee[MAXC],mag=40;
 for(int i=0;i<m;i++){int g=ord[i],q=cs[g],hit=0,e=0;if(!o->dec)for(e=0;e<n;e++)if(T->st[first+e]==q){hit=1;break;}
  int c=cp[g]/120;if(c>11)c=11;hit=ask(o,&M->fl[cn[g]>4?3:cn[g]-1][c][near[g]*3+(found>2)+(found>6)],hit);if(!hit)continue;
  double x=(sla[q]-la)*kx,y=(slo[q]-lo)*ky,corr=0,cw=.05;for(int z=0;z<found;z++){double a=x-ex[z],b=y-ey[z],w=4e4/(a*a+b*b+4e4);corr+=w*ee[z];cw+=w;}
  int pr=(int)floor(cp[g]+corr/cw+.5);if(pr<0)pr=0;int d=o->dec?0:T->se[first+e]-pr;
  if(ROUND>1){pr=(pr+ROUND/2)/ROUND;d=o->dec?0:T->se[first+e]/ROUND-pr;}
  d=rice(o,&M->res[mg(mag)][cn[g]>2?2:cn[g]-1],d);int v=(pr+d)*ROUND;if(!o->dec)used[e]=1;
  ee[found]=v-cp[g];ex[found]=x;ey[found]=y;mag=(mag+abs(d))/2;fs[found]=q;ft[found]=v;fd[found++]=cd[g];}
 int k=rice(o,&M->cnt,n-found),last=m?cs[ord[0]]:0,e=0;
 for(int i=0;i<k;i++){int q=0,v=0;if(!o->dec){while(used[e])e++;q=T->st[first+e];v=T->se[first+e];e++;}q=last+=rice(o,&M->nw,q-last);double a=(sla[q]-la)*kx,b=(slo[q]-lo)*ky;float dd=(float)sqrt(a*a+b*b);int p=(int)(dd*(SLOPE*1.1))/ROUND;v=(p+rice(o,&M->far,v/ROUND-p))*ROUND;fs[found]=q;ft[found]=v;fd[found++]=dd;}
 // order: seconds, then station
 for(int i=0;i<found;i++){int b=i,v=ft[i],q=fs[i];float d=fd[i];while(b&&(ft[b-1]>v||(ft[b-1]==v&&fs[b-1]>q))){ft[b]=ft[b-1];fs[b]=fs[b-1];fd[b]=fd[b-1];b--;}ft[b]=v;fs[b]=q;fd[b]=d;}
 for(int i=0;i<found;i++){T->st[at]=fs[i];T->se[at]=ft[i];T->di[at++]=fd[i];}T->off[t+1]=at;}
static int KC=3,KS=4;
static int nearest(Ref*R,int nn,int K,Set*s,int j,int la,int lo,double kx,double ky,double lim){double a=(s->la[j]-la)*kx,b=(s->lo[j]-lo)*ky,d=a*a+b*b;if(d>lim)return nn;int k=nn<K?nn++:(d<R[K-1].d2?K-1:-1);if(k<0)return nn;while(k&&R[k-1].d2>d){R[k]=R[k-1];k--;}R[k]=(Ref){s,j,d};return nn;}
// both sets of a part: coarse tiles, then the six outer children of every split one (in S all seven, the middle one copied)
static void part(IO*o,Set*C,Set*S,const int*split){static __thread Model Mc,Ms;init(&Mc);init(&Ms);double kx=111.2e3/1e7;
 double c0=C->la[C->n/2]*1e-7*M_PI/180,c2=c0*c0,ky=kx*(1-c2/2+c2*c2/24-c2*c2*c2/720);
 for(int i=0;i<C->n;i++){Ref R[8];int nn=0;for(int j=i-1;j>=0&&j>=i-BACK;j--)nn=nearest(R,nn,KC,C,j,C->la[i],C->lo[i],kx,ky,4e6);tile(o,&Mc,C,i,R,nn,kx,ky);}
 int s=0;for(int i=0;i<C->n;i++){if(!split[i])continue;Ref B[6];int nb=0;for(int j=i-40<0?0:i-40;j<C->n&&j<i+40;j++)if(j!=i)nb=nearest(B,nb,6,C,j,C->la[i],C->lo[i],kx,ky,2.2e6);
  // the middle child is the coarse tile
  {int f=S->off[s],a=C->off[i],n=C->off[i+1]-a;memcpy(S->st+f,C->st+a,4*n);memcpy(S->se+f,C->se+a,4*n);memcpy(S->di+f,C->di+a,4*n);S->off[s+1]=f+n;}
  for(int c=1;c<7;c++){Ref R[8];int nn=0,t=s+c;nn=nearest(R,nn,KS,C,i,S->la[t],S->lo[t],kx,ky,9e9);for(int j=1;j<c;j++)nn=nearest(R,nn,KS,S,s+j,S->la[t],S->lo[t],kx,ky,9e9);for(int j=0;j<nb;j++)nn=nearest(R,nn,KS,C,B[j].t,S->la[t],S->lo[t],kx,ky,9e9);tile(o,&Ms,S,t,R,nn,kx,ky);}
  s+=7;}}
#ifndef LIB
static double now(){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec+t.tv_nsec*1e-9;}
static int*rd(FILE*f,long n){int*x=malloc(4*n+64);if(fread(x,4,n,f)!=(size_t)n)exit(1);return x;}
int main(int c,char**v){if(c>2)ROUND=atoi(v[2]);if(c>3)KC=atoi(v[3]);if(c>4)KS=atoi(v[4]);FILE*f=fopen(v[1],"rb");int h[4];fread(h,4,4,f);int*split=rd(f,h[0]);sla=rd(f,h[2]);slo=rd(f,h[2]);
 int*Cla=rd(f,h[0]),*Clo=rd(f,h[0]),*Co=rd(f,h[0]+1),*Cs=rd(f,Co[h[0]]),*Ct=rd(f,Co[h[0]]);int NS=7*h[1],*Sla=rd(f,NS),*Slo=rd(f,NS),*So=rd(f,NS+1),*Ss=rd(f,So[NS]),*St=rd(f,So[NS]);
 double te=0,td=0;long ca=0,cb=0,bad=0,walks=0;double worst=0;int P=20000,s0=0;
 for(int p=0;p<h[0];p+=P){int n=h[0]-p<P?h[0]-p:P,ns=0;for(int i=p;i<p+n;i++)ns+=7*split[i];
  Set X[2][2];for(int d=0;d<2;d++)for(int g=0;g<2;g++){Set*s=&X[d][g];int first=g?s0:p,k=g?ns:n;int*of=(g?So:Co)+first;long m=of[k]-of[0];*s=(Set){k,(g?Sla:Cla)+first,(g?Slo:Clo)+first,calloc(k+1,4),calloc(m+64,4),calloc(m+64,4),calloc(m+64,4)};
   if(!d){for(int i=0;i<=k;i++)s->off[i]=of[i]-of[0];memcpy(s->st,(g?Ss:Cs)+of[0],4*m);for(long i=0;i<m;i++)s->se[i]=((g?St:Ct)[of[0]+i]+ROUND/2)/ROUND*ROUND;}}
  if(ROUND>1)for(int g=0;g<2;g++){Set*s=&X[0][g];for(int t=0;t<s->n;t++)for(int i=s->off[t]+1;i<s->off[t+1];i++)for(int b=i;b>s->off[t]&&s->se[b-1]==s->se[b]&&s->st[b-1]>s->st[b];b--){int q=s->st[b];s->st[b]=s->st[b-1];s->st[b-1]=q;}}
  long room=8l*(X[0][0].off[n]+X[0][1].off[ns])+1000;u8*A=malloc(room),*B=malloc(room);IO o={0,A,B,A,B,~0u,0,0,0,1,0,0};double t=now();part(&o,&X[0][0],&X[0][1],split+p);for(int i=0;i<5;i++)shl(&o);putb(&o,0,16);memset(o.b,0,8);te+=now()-t;
  ca+=o.a-A;cb+=o.b-B;if(getenv("OUT")){char nm[300];sprintf(nm,"%s/part-%02d.raw",getenv("OUT"),p/P);FILE*w=fopen(nm,"wb");int hd[8]={p,n,ns,X[0][0].off[n],X[0][1].off[ns],(int)(o.a-A),(int)(o.b-B),s0};fwrite(hd,4,8,w);fwrite(A,1,o.a-A,w);fwrite(B,1,o.b-B,w);fclose(w);}
  IO q={1,A+5,B,A,B,~0u,0,0,0,0,0,0};for(int i=1;i<5;i++)q.code=q.code<<8|A[i];t=now();part(&q,&X[1][0],&X[1][1],split+p);t=now()-t;td+=t;if(t>worst)worst=t;
  for(int g=0;g<2;g++){Set*a=&X[0][g],*b=&X[1][g];long m=a->off[a->n];walks+=m;bad+=memcmp(a->off,b->off,4l*a->n+4)!=0;for(long i=0;i<m;i++)bad+=a->st[i]!=b->st[i]||a->se[i]!=b->se[i];}
  for(int d=0;d<2;d++)for(int g=0;g<2;g++){free(X[d][g].off);free(X[d][g].st);free(X[d][g].se);free(X[d][g].di);}free(A);free(B);s0+=ns;}
 printf("round %d refs %d %d: %.2f MB (which stops %.2f, numbers %.2f), %ld walks, wrong %ld, encode %.1f s, decode %.2f s, slowest part %.3f s\n",ROUND,KC,KS,(ca+cb)/1e6,ca/1e6,cb/1e6,walks,bad,te,td,worst);}
#endif

#ifdef WASM
extern u8 __heap_base;static u8*top;
__attribute__((export_name("reset")))void reset(void){top=&__heap_base;}
__attribute__((export_name("take")))void*take(u32 bytes){u8*p=(u8*)(((u32)top+15)&~15u);top=p+bytes+64;u32 need=((u32)top+65535)>>16,have=__builtin_wasm_memory_size(0);if(need>have&&__builtin_wasm_memory_grow(0,need-have)==(__SIZE_TYPE__)-1)return 0;return p;}
__attribute__((export_name("stations")))void stations(int*a,int*b){sla=a;slo=b;}
// decodes a part and lays the lists out in the order of the mixed set: offsets (one per tile, and the end), stations, seconds
__attribute__((export_name("decode")))int decode(int n,int*cla,int*clo,int*split,int cw,int ns,int*la,int*lo,int sw,u8*A,u8*B,u32*offsets,int*st,u16*se){
 Set C={n,cla,clo,take(4*n+4),take(4*cw),take(4*cw),take(4*cw)},S={ns,la,lo,take(4*ns+4),take(4*sw),take(4*sw),take(4*sw)};C.off[0]=S.off[0]=0;
 IO q={1,A+5,B,A,B,~0u,0,0,0,0,0,0};for(int i=1;i<5;i++)q.code=q.code<<8|A[i];part(&q,&C,&S,split);
 int at=0,t=0,s=0;for(int i=0;i<n;i++){Set*X=split[i]?&S:&C;int a=split[i]?s:i,b=split[i]?s+7:i+1;if(split[i])s+=7;for(;a<b;a++){offsets[t++]=at;for(int e=X->off[a];e<X->off[a+1];e++){st[at]=X->st[e];se[at++]=X->se[e];}}}offsets[t]=at;return at;}
#endif
