// ways stations.txt out e1 e2 seed : for each station, 15 starts by chance (one per hour 6-21): minutes to every station within 60 min, without and with a way of e1 (S-Bahn, underground) or e2 (train) seconds at the first boarding and the last exit
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
#define CH 8
typedef struct{int t,pos,a,b,dep,arr,in,out;}H;
static void*rd(const char*f,long*n){FILE*p=fopen(f,"rb");fseek(p,0,2);*n=ftell(p);rewind(p);void*b=malloc(*n);if(fread(b,1,*n,p)!=*n)exit(1);fclose(p);return b;}
static H*h;static long nh;static int N,NT,*fo,*ft,*of,*by;static float*w;static uint8_t*md;
static int cd(const void*a,const void*b){const H*x=h+*(int*)a,*y=h+*(int*)b;return x->dep!=y->dep?x->dep-y->dep:x->pos-y->pos;}
typedef struct{int s,n;}Z;static Z*z;static int*B,*tp,*se,*tl;static char*sta;
#define BIG 0x7f7f7f7f
static int run(int st,int t,int R,const int*e,int*V,uint8_t*M,int*lst){int D=t+R,nz=0,ns=0,nt=0,nl=0;static int hd[800];memset(hd,-1,sizeof hd);
#define RD(u,x) if((x)<=D&&(x)<B[u]){if(B[u]==BIG)se[ns++]=u;B[u]=x;z[nz]=(Z){u,hd[(x)-t]};hd[(x)-t]=nz++;}
#define VI(u,x,m) if((x)<V[u]){if(V[u]==BIG)lst[nl++]=u;V[u]=x;M[u]=m;}
 VI(st,t,9)RD(st,t)sta[st]=1;for(int j=fo[st];j<fo[st+1];j++){int u=ft[2*j],x=t+ft[2*j+1];VI(u,x,9)RD(u,x)sta[u]=1;}
 for(int g=0;g<=R;g++)for(int p=hd[g];p>=0;p=hd[g]){hd[g]=z[p].n;int u=z[p].s;if(B[u]!=t+g)continue;int first=sta[u],T=t+g+(first?0:CH),lo=of[u],hi=of[u+1];while(lo<hi){int m=(lo+hi)/2;if(h[by[m]].dep<T)lo=m+1;else hi=m;}
  for(;lo<of[u+1]&&h[by[lo]].dep<=D;lo++){long i=by[lo];int tr=h[i].t,ps=h[i].pos,m=md[tr];if(!h[i].in||tp[tr]<=ps||(first&&h[i].dep<T+e[m]))continue;int en=tp[tr];if(en==BIG)tl[nt++]=tr;tp[tr]=ps;for(;i<nh&&h[i].t==tr&&h[i].pos<en&&h[i].arr<=D;i++)if(h[i].out){int b=h[i].b,a=h[i].arr;VI(b,a+e[m],m)RD(b,a)for(int j=fo[b];j<fo[b+1];j++){int y=ft[2*j],x=a+ft[2*j+1];VI(y,x+e[m],m)RD(y,x)}}}}
 for(int i=0;i<ns;i++){B[se[i]]=BIG;}for(int i=0;i<nt;i++)tp[tl[i]]=BIG;sta[st]=0;for(int j=fo[st];j<fo[st+1];j++)sta[ft[2*j]]=0;return nl;}
int main(int c,char**v){long n;h=rd("hops.bin",&n);nh=n/sizeof(H);w=rd("weight.bin",&n);N=n/4;fo=rd("foff.bin",&n);ft=rd("foot.bin",&n);md=rd("mode.bin",&n);NT=n;of=calloc(N+2,4);by=malloc(nh*4);for(long i=0;i<nh;i++)of[h[i].a+1]++;for(int i=0;i<N;i++)of[i+1]+=of[i];int*q=malloc((N+1)*4);memcpy(q,of,(N+1)*4);for(long i=0;i<nh;i++)by[q[h[i].a]++]=i;for(int i=0;i<N;i++)qsort(by+of[i],of[i+1]-of[i],4,cd);
 z=malloc(30000000*sizeof(Z));B=malloc(N*4);tp=malloc(NT*4);se=malloc(N*4);tl=malloc(NT*4);sta=calloc(N,1);memset(B,127,N*4);memset(tp,127,NT*4);int*V0=malloc(N*4),*V1=malloc(N*4),*l0=malloc(N*4),*l1=malloc(N*4);uint8_t*M0=malloc(N),*M1=malloc(N);memset(V0,127,N*4);memset(V1,127,N*4);
 int e0[3]={0,0,0},e1[3]={0,atoi(v[3])/15,atoi(v[4])/15};srand(atoi(v[5]));FILE*f=fopen(v[1],"r"),*o=fopen(v[2],"wb");int st;while(fscanf(f,"%d",&st)==1){double S[4]={0};for(int k=6;k<21;k++){int t=k*240+rand()%240;int n0=run(st,t,360,e0,V0,M0,l0),n1=run(st,t,360,e1,V1,M1,l1);
   for(int i=0;i<n0;i++){int u=l0[i];if(w[u]<=0||M0[u]==9||V0[u]>t+240)continue;double d=((V1[u]<t+360?V1[u]:t+360)-V0[u])/4.;S[0]+=w[u];S[1]+=w[u]*d;S[2]+=w[u]*(M0[u]>0);S[3]+=w[u]*(V0[u]-t)/4.;}
   for(int i=0;i<n0;i++)V0[l0[i]]=BIG;for(int i=0;i<n1;i++)V1[l1[i]]=BIG;}
  float A[4]={S[0],S[1],S[2],S[3]};fwrite(A,4,4,o);}
}
