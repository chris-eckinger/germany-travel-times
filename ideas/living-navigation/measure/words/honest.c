// honest <stops> <first> <step> <out> <goals> <feet> <change s> <starts>: per goal and home, <starts> starts every 5 minutes from 8:00 on (145: until 20:00, 73: until 14:00) with the quickest trip: mean minutes in all, mean wait before the first vehicle, quickest trip of the day (wait left out), middle trip (wait left out), share of the day with a trip at most 5 minutes longer than the quickest, mean number of changes
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef int I;typedef struct{I d,a,p,r,f,n;}E;
static void*rd(const char*f,long*b){FILE*q=fopen(f,"rb");fseek(q,0,2);*b=ftell(q);rewind(q);void*p=malloc(*b+4);if(!fread(p,1,*b,q))exit(1);fclose(q);return p;}
static int cmp(const void*a,const void*b){return*(I*)a-*(I*)b;}
int main(int c,char**v){long b;int n=atoi(v[1]),f0=atoi(v[2]),sp=atoi(v[3]);I*H=rd("hopsw.bin",&b);long nh=b/24;I CH=atoi(v[7]),NS=atoi(v[8]),*F=rd(v[6],&b);long nf=b/12;I*C=rd(v[5],&b);int nc=b/4;
 I*fo=calloc(n+2,4);for(long i=0;i<nf;i++)fo[F[3*i]+1]++;for(int i=0;i<n;i++)fo[i+1]+=fo[i];int mt=0;for(long i=0;i<nh;i++)if(H[6*i+4]>mt)mt=H[6*i+4];
 int nm=(nc-f0+sp-1)/sp;I*T=rd("homes-off.bin",&b);int nt=b/4-1;I*Q=rd("homes-stop.bin",&b);I*Z=rd("homes-sec.bin",&b);float*O=calloc((long)nm*nt*6,4);
 #pragma omp parallel
 {I*hd=malloc(4*n),*TA=malloc(4*(mt+1)),*TL=malloc(4*(mt+1)),*TR=malloc(4*(mt+1)),*TF=malloc(4*(mt+1)),*TN=malloc(4*(mt+1)),*wt=malloc(4*n);long cap=40000000;E*P=malloc(cap*sizeof(E));
 #pragma omp for schedule(dynamic,1)
 for(int k=0;k<nm;k++){int g=C[f0+k*sp];memset(hd,0xff,4*n);memset(TA,0x7f,4*(mt+1));memset(wt,0x7f,4*n);long np=0;wt[g]=0;for(int f=fo[g];f<fo[g+1];f++)wt[F[3*f+1]]=F[3*f+2];
  for(long i=0;i<nh;i++){I*h=H+6*i,w=h[1],t=h[4];if(h[5]&2){if(wt[w]<100000&&h[3]+wt[w]<TA[t]){TA[t]=h[3]+wt[w];TL[t]=h[3];TR[t]=0;TF[t]=wt[w];TN[t]=0;}
    I x=h[3]+CH,e=hd[w];while(e>=0&&P[e].d<x)e=P[e].p;if(e>=0&&P[e].a<TA[t]){TA[t]=P[e].a;TL[t]=h[3];TR[t]=P[e].r;TF[t]=P[e].f;TN[t]=P[e].n+1;}}
   I best=TA[t];if(best>200000||!(h[5]&1))continue;
   I u=h[0];for(int f=fo[u]-1;f<fo[u+1];f++){I y=f<fo[u]?u:F[3*f+1],s=f<fo[u]?0:F[3*f+2],d=h[2]-s,e=hd[y],l=-1;while(e>=0&&P[e].d<d){l=e;e=P[e].p;}if(e>=0&&P[e].a<=best)continue;
    if(np>=cap){fprintf(stderr,"full\n");exit(1);}I z=np++;P[z]=(E){d,best,e,TL[t]-h[2]+TR[t],TF[t]+s,TN[t]};if(e>=0&&P[e].d==d)P[z].p=P[e].p;
    if(l<0)hd[y]=z;else{I q=hd[y],keep=-1;while(q>=0&&P[q].d<d&&P[q].a<best){keep=q;q=P[q].p;}if(keep<0)hd[y]=z;else P[keep].p=z;}}}
  for(int a=0;a<nt;a++){float*o=O+6*((long)k*nt+a);int m=T[a+1]-T[a];if(m>60)m=60;I cu[60];for(int i=0;i<m;i++)cu[i]=hd[Q[T[a]+i]];double s[6]={0};I tr[145];int bad=0;
   for(int j=0;j<NS&&!bad;j++){I t0=28800+300*j,bi=-1,be=-1;for(int i=0;i<m;i++){I e=cu[i];while(e>=0&&P[e].d<t0+Z[T[a]+i])e=P[e].p;cu[i]=e;if(e>=0&&(be<0||P[e].a<P[be].a||(P[e].a==P[be].a&&P[e].d-Z[T[a]+i]>P[be].d-Z[T[a]+bi]))){be=e;bi=i;}}
    if(be<0){bad=1;break;}E*p=P+be;I w=Z[T[a]+bi],first=p->d-t0-w,all=p->a-t0;s[0]+=all;s[1]+=first;s[5]+=60*p->n;tr[j]=all-first;}
   if(!bad){qsort(tr,NS,4,cmp);s[2]=(double)NS*tr[0];s[3]=(double)NS*tr[NS/2];int q=0;while(q<NS&&tr[q]<=tr[0]+300)q++;s[4]=60*q;}for(int i=0;i<6;i++)o[i]=bad?1e6:s[i]/NS/60;}}}
 FILE*o=fopen(v[4],"wb");fwrite(O,4,(long)nm*nt*6,o);fclose(o);}
