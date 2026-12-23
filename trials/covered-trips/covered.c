// Trips that another single trip makes needless: Y covers X if at every stop where X takes people on, Y does so too and not earlier,
// and at every stop where X lets people off, Y does so not later. stdin: header n_trips n_hops n_stations, then arrays (int32).
// Also: single boardings (trip, stop) covered that way for the rest of the trip.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef int I;I n,H,S,*f,*a,*b,*dep,*arr,*fl,*mo;
static I*rd(long k){I*p=malloc(4*k+4);if(fread(p,4,k,stdin)!=k)exit(1);return p;}
static I*D;static int cmp(const void*x,const void*y){I i=*(I*)x,j=*(I*)y;return a[i]!=a[j]?(a[i]<a[j]?-1:1):dep[i]!=dep[j]?(dep[i]<dep[j]?-1:1):i<j?-1:i>j;}
// does the trip of hop y, from there on, cover the trip of hop x from there on? ends ex, ey exclusive
static int covers(I x,I ex,I y,I ey){int same=1;I yy=y;for(I i=x;i<ex;i++){
    if(i>x&&(fl[i]&1)){while(yy<ey&&a[yy]!=a[i])yy++;  if(yy>=ey||!(fl[yy]&1)||dep[yy]<dep[i])return 0;if(dep[yy]!=dep[i])same=0;}
    if(fl[i]&2){I q=yy;while(q<ey&&b[q]!=b[i])q++;if(q>=ey||!(fl[q]&2)||arr[q]>arr[i])return 0;if(arr[q]!=arr[i])same=0;yy=q;}
  }return same&&dep[y]==dep[x]?2:1;}
int main(){I h[3];if(fread(h,4,3,stdin)!=3)return 1;n=h[0];H=h[1];S=h[2];f=rd(n+1);a=rd(H);b=rd(H);dep=rd(H);arr=rd(H);fl=rd(H);mo=rd(n);
  I*T=malloc(4L*H);for(I t=0;t<n;t++)for(I i=f[t];i<f[t+1];i++)T[i]=t;
  D=malloc(4L*H);I m=0;for(I i=0;i<H;i++)if(fl[i]&1)D[m++]=i;qsort(D,m,4,cmp);
  I*pos=malloc(4L*H);for(I k=0;k<m;k++)pos[D[k]]=k;
  char*gone=calloc(n,1);long B=0,bc=0,bs=0,ho=0,g1=0,g2=0,M[3]={0};FILE*o=fopen("covered.txt","w");
  for(I t=0;t<n;t++){int first=1;for(I i=f[t];i<f[t+1];i++)if(fl[i]&1){B++;I q=i;while(q<f[t+1]&&!(fl[q]&2))q++;if(q>=f[t+1]){bc++;first=0;continue;}
      int c=0;I k=pos[i];while(k>0&&a[D[k-1]]==a[i]&&dep[D[k-1]]==dep[i])k--;
      for(;k<m&&a[D[k]]==a[i]&&dep[D[k]]<arr[q];k++){I y=D[k],u=T[y];if(u==t||mo[u]!=mo[t]||gone[u])continue;int r=covers(i,f[t+1],y,f[u+1]);if(r==2&&u>t&&!first){r=0;}
        if(r){c=r;if(first){gone[t]=1;if(r==2)g1++;else g2++;ho+=f[t+1]-f[t];M[mo[t]]++;fprintf(o,"%d %d %d\n",t,u,r);}break;}}
      if(c)bc++;first=0;}}
  printf("trips %d, needless %ld (same times and stops or more %ld, otherwise covered %ld) with %ld of %d hops; bus %ld underground %ld train %ld; boardings %ld, covered %ld\n",n,g1+g2,g1,g2,ho,H,M[0],M[1],M[2],B,bc);}
