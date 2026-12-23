// prof <n> <first> <step> <out>: for every place m (each step-th) and source a: minutes A (leave at a random minute, waiting counted), B (wait at home not counted), C (best trip that leaves within the next hour), trips
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef int I;typedef struct{I d,a,p;}E;
static void*rd(const char*f,long*b){FILE*q=fopen(f,"rb");fseek(q,0,2);*b=ftell(q);rewind(q);void*p=malloc(*b+4);if(!fread(p,1,*b,q))exit(1);fclose(q);return p;}
int main(int c,char**v){long b;int n=atoi(v[1]),f0=atoi(v[2]),sp=atoi(v[3]);I*H=rd("hopsw.bin",&b);long nh=b/24;I*F=rd("feet.bin",&b);long nf=b/12;I*C=rd("cand.bin",&b);int nc=b/4;I*S=rd("src.bin",&b);int ns=b/4;
 I*fo=calloc(n+2,4);for(long i=0;i<nf;i++)fo[F[3*i]+1]++;for(int i=0;i<n;i++)fo[i+1]+=fo[i];int mt=0;for(long i=0;i<nh;i++)if(H[6*i+4]>mt)mt=H[6*i+4];
 int nm=(nc-f0+sp-1)/sp;float*O=calloc((long)nm*ns*4,4);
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
  for(int a=0;a<ns;a++){float*o=O+4*((long)k*ns+a);if(S[a]==g)continue;I e=hd[S[a]];double A=0,B=0,Q=0;int m=0,tr=0,bad=0;
   for(I x=e;x>=0;x=P[x].p)if(P[x].d>=32400&&P[x].d<72000)tr++;
   for(I t=32400;t<64800;t+=300,m++){while(e>=0&&P[e].d<t)e=P[e].p;if(e<0){bad=1;break;}A+=P[e].a-t;B+=P[e].a-P[e].d;I bt=P[e].a-P[e].d;for(I x=P[e].p;x>=0&&P[x].d<=t+3600;x=P[x].p)if(P[x].a-P[x].d<bt)bt=P[x].a-P[x].d;Q+=bt;}
   if(bad)o[0]=o[1]=o[2]=1e9;else{o[0]=A/m/60;o[1]=B/m/60;o[2]=Q/m/60;}o[3]=tr;}}}
 FILE*o=fopen(v[4],"wb");fwrite(O,16,(long)nm*ns,o);fclose(o);}
