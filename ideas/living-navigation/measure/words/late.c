// late <stops> <first> <step> <out> <goals> <feet>: from each goal home, minutes for leaving 8:00 to 30:00 every 5 minutes, waiting included. The timetable is read backwards.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define K 200000
#define M 265
typedef int I;typedef struct{I d,a,p;}E;
static void*rd(const char*f,long*b){FILE*q=fopen(f,"rb");fseek(q,0,2);*b=ftell(q);rewind(q);void*p=malloc(*b+4);if(!fread(p,1,*b,q))exit(1);fclose(q);return p;}
int main(int c,char**v){long b;int n=atoi(v[1]),f0=atoi(v[2]),sp=atoi(v[3]);I*S=rd("hopsw.bin",&b);long nh=b/24;I*F=rd(v[6],&b);long nf=b/12;I*C=rd(v[5],&b);int nc=b/4;
 // backwards: both ends and both times swapped, sorted by arrival; within a trip the first ride first
 I*H=malloc(nh*24);{I*at=calloc(K+2,4);for(long i=0;i<nh;i++)at[S[6*i+3]+1]++;for(int i=0;i<=K;i++)at[i+1]+=at[i];for(long i=nh-1;i>=0;i--){I*s=S+6*i,*h=H+6L*at[s[3]]++;h[0]=s[1];h[1]=s[0];h[2]=K-s[3];h[3]=K-s[2];h[4]=s[4];h[5]=(s[5]&1)<<1|(s[5]>>1&1);}free(at);free(S);}
 I*fo=calloc(n+2,4);for(long i=0;i<nf;i++)fo[F[3*i]+1]++;for(int i=0;i<n;i++)fo[i+1]+=fo[i];int mt=0;for(long i=0;i<nh;i++)if(H[6*i+4]>mt)mt=H[6*i+4];
 int nm=(nc-f0+sp-1)/sp;I*T=rd("homes-off.bin",&b);int nt=b/4-1;I*Q=rd("homes-stop.bin",&b);I*Z=rd("homes-sec.bin",&b);short*O=malloc((long)nm*nt*M*2);
 #pragma omp parallel
 {I*hd=malloc(4*n),*TA=malloc(4*(mt+1)),*wt=malloc(4*n);long cap=60000000;E*P=malloc(cap*sizeof(E));
 #pragma omp for schedule(dynamic,1)
 for(int k=0;k<nm;k++){int g=C[f0+k*sp];memset(hd,0xff,4*n);memset(TA,0x7f,4*(mt+1));memset(wt,0x7f,4*n);long np=0;wt[g]=0;for(int f=fo[g];f<fo[g+1];f++)wt[F[3*f+1]]=F[3*f+2];
  for(long i=0;i<nh;i++){I*h=H+6*i,w=h[1],best=TA[h[4]];if(h[5]&2){if(wt[w]<100000&&h[3]+wt[w]<best)best=h[3]+wt[w];I x=h[3]+180,e=hd[w];while(e>=0&&P[e].d<x)e=P[e].p;if(e>=0&&P[e].a<best)best=P[e].a;}
   if(best>K)continue;TA[h[4]]=best;if(!(h[5]&1))continue;
   I u=h[0];for(int f=fo[u]-1;f<fo[u+1];f++){I y=f<fo[u]?u:F[3*f+1],d=f<fo[u]?h[2]:h[2]-F[3*f+2],e=hd[y],l=-1;while(e>=0&&P[e].d<d){l=e;e=P[e].p;}if(e>=0&&P[e].a<=best)continue;
    if(np>=cap){fprintf(stderr,"full\n");exit(1);}I z=np++;P[z]=(E){d,best,e};if(e>=0&&P[e].d==d)P[z].p=P[e].p;
    if(l<0)hd[y]=z;else{I q=hd[y],keep=-1;while(q>=0&&P[q].d<d&&P[q].a<best){keep=q;q=P[q].p;}if(keep<0)hd[y]=z;else P[keep].p=z;}}}
  for(int a=0;a<nt;a++){I B[M];for(int j=0;j<M;j++)B[j]=1<<29;for(int i=T[a];i<T[a+1];i++)for(I e=hd[Q[i]];e>=0;e=P[e].p){I leave=K-P[e].a,home=K-P[e].d+Z[i],j=(leave-28800)/300;if(leave<28800)continue;if(j>=M)j=M-1;if(home<B[j])B[j]=home;}
   for(int j=M-2;j>=0;j--)if(B[j+1]<B[j])B[j]=B[j+1];
   short*o=O+((long)k*nt+a)*M;for(int j=0;j<M;j++){I u=B[j]-28800-300*j;o[j]=B[j]>=1<<29||u>1900000?32000:(u+30)/60;}}}}
 FILE*o=fopen(v[4],"wb");fwrite(O,2,(long)nm*nt*M,o);fclose(o);}
