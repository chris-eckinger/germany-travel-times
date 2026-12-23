// habit <stops> <first> <step> <out> <goals> <homes>: for every goal and home, minutes when leaving 8:00 to 20:00, averaged:
// 0 always the best stop at that moment, 1 always the same stop (and those within 200 m of it), 2 always the nearest, 3 the better of two known stops, 4 share of times on which the habitual stop is as good as the best (within 1 min)
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef int I;typedef struct{I d,a,p;}E;
static void*rd(const char*f,long*b){FILE*q=fopen(f,"rb");fseek(q,0,2);*b=ftell(q);rewind(q);void*p=malloc(*b+4);if(!fread(p,1,*b,q))exit(1);fclose(q);return p;}
int main(int c,char**v){long b;int n=atoi(v[1]),f0=atoi(v[2]),sp=atoi(v[3]);I*H=rd("hopsw.bin",&b);long nh=b/24;I*F=rd("feet.bin",&b);long nf=b/12;I*C=rd(v[5],&b);int nc=b/4;
 I*fo=calloc(n+2,4);for(long i=0;i<nf;i++)fo[F[3*i]+1]++;for(int i=0;i<n;i++)fo[i+1]+=fo[i];int mt=0;for(long i=0;i<nh;i++)if(H[6*i+4]>mt)mt=H[6*i+4];
 int nm=(nc-f0+sp-1)/sp;I*T=rd("homes-off.bin",&b);int nt=b/4-1;I*Q=rd("homes-stop.bin",&b);I*Z=rd("homes-sec.bin",&b);unsigned long long*G=rd("homes-near.bin",&b);float*O=calloc((long)nm*nt*5,4);
 #pragma omp parallel
 {I*hd=malloc(4*n),*TA=malloc(4*(mt+1)),*wt=malloc(4*n);long cap=60000000;E*P=malloc(cap*sizeof(E));
 #pragma omp for schedule(dynamic,2)
 for(int k=0;k<nm;k++){int g=C[f0+k*sp];memset(hd,0xff,4*n);memset(TA,0x7f,4*(mt+1));memset(wt,0x7f,4*n);long np=0;wt[g]=0;for(int f=fo[g];f<fo[g+1];f++)wt[F[3*f+1]]=F[3*f+2];
  for(long i=0;i<nh;i++){I*h=H+6*i,w=h[1],best=TA[h[4]];if(h[5]&2){if(wt[w]<100000&&h[3]+wt[w]<best)best=h[3]+wt[w];I x=h[3]+180;I e=hd[w];while(e>=0&&P[e].d<x)e=P[e].p;if(e>=0&&P[e].a<best)best=P[e].a;}
   if(best>200000)continue;TA[h[4]]=best;if(!(h[5]&1))continue;
   I u=h[0];for(int f=fo[u]-1;f<fo[u+1];f++){I y=f<fo[u]?u:F[3*f+1],d=f<fo[u]?h[2]:h[2]-F[3*f+2];
    I e=hd[y],l=-1;while(e>=0&&P[e].d<d){l=e;e=P[e].p;} if(e>=0&&P[e].a<=best)continue; // l: last with smaller d
    if(np>=cap){fprintf(stderr,"full\n");exit(1);} I z=np++;P[z]=(E){d,best,e}; // drop entries with smaller d and arrival >= best: they are nearest to z
    if(e>=0&&P[e].d==d)P[z].p=P[e].p;
    if(l<0)hd[y]=z;else{ // head side: arrivals grow with d, so those with a>=best form the tail end before z
      I q=hd[y],keep=-1;while(q>=0&&P[q].d<d&&P[q].a<best){keep=q;q=P[q].p;} if(keep<0)hd[y]=z;else P[keep].p=z;}}}
  static const int M=145; int(*R)[145]=malloc(sizeof(int)*145*64);
  for(int a=0;a<nt;a++){float*o=O+5*((long)k*nt+a);int b0=T[a],m=T[a+1]-b0;if(m>64)m=64;
   for(int i=0;i<m;i++){I e=hd[Q[b0+i]];for(int j=0;j<M;j++){I t=28800+300*j,y=t+Z[b0+i];while(e>=0&&P[e].d<y)e=P[e].p;R[i][j]=e<0?1<<28:P[e].a-t;}}
   double all=0;int bad=0;int best[145];for(int j=0;j<M;j++){int x=1<<28;for(int i=0;i<m;i++)if(R[i][j]<x)x=R[i][j];best[j]=x;if(x>=1<<28)bad=1;all+=x;}
   o[0]=bad?1e9:all/M/60;double one=1e18,two=1e18,near=0;int w1=0,nearest=0;
   // the habitual stop with its neighbours (G: bits of the stops within 200 m)
   static __thread int Y[64][145];for(int i=0;i<m;i++){double u=0;for(int j=0;j<M;j++){int x=1<<28;for(int h=0;h<m;h++)if((G[b0+i]>>h&1)&&R[h][j]<x)x=R[h][j];Y[i][j]=x;u+=x;}if(u<one){one=u;w1=i;}if(Z[b0+i]<Z[b0+nearest])nearest=i;}
   for(int j=0;j<M;j++)near+=Y[nearest][j];
   for(int i=0;i<m;i++)for(int h=i;h<m;h++){double u=0;for(int j=0;j<M;j++)u+=Y[i][j]<Y[h][j]?Y[i][j]:Y[h][j];if(u<two)two=u;}
   int same=0;for(int j=0;j<M;j++)same+=Y[w1][j]<=best[j]+60;o[1]=one/M/60;o[2]=near/M/60;o[3]=two/M/60;o[4]=same/(float)M;}}}
 FILE*o=fopen(v[4],"wb");fwrite(O,4,(long)nm*nt*5,o);fclose(o);}
