#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
/* city.c FOLDER CITIES part parts: minutes from each city (all stops within 1 km of its point) to every place, mean of three starts, up to 3 h */
typedef struct{int d,e,a,b,t,f;}C;
static void*rd(const char*W,const char*p,long*n){char b[300];sprintf(b,"%s/%s",W,p);FILE*f=fopen(b,"rb");fseek(f,0,2);*n=ftell(f);rewind(f);void*x=malloc(*n+8);if(fread(x,1,*n,f)!=*n)exit(1);fclose(f);return x;}
int main(int z_,char**v){long n;C*c=rd(v[1],"c.bin",&n);long nc=n/sizeof(C);int*fi=rd(v[1],"fi.bin",&n);long ns=n/4-1;int*f=rd(v[1],"f.bin",&n),*pi_=rd(v[1],"pi.bin",&n);long np=n/4-1;int*p=rd(v[1],"p.bin",&n);double*s=rd(v[1],"s.bin",&n),*q=rd(v[1],"q.bin",&n);double*ci=rd(v[2],"cities.bin",&n);int nci=n/16,part=atoi(v[3]),parts=atoi(v[4]);
 int nt=0;for(long i=0;i<nc;i++)if(c[i].t>=nt)nt=c[i].t+1;long*first=malloc(3000*8);{long i=0;for(int m=0;m<3000;m++){while(i<nc&&c[i].d<m*60)i++;first[m]=i;}}
 int*arr=malloc(ns*4);char*tb=malloc(nt),*rode=malloc(ns);int T[3]={7*3600+600,11*3600+1500,16*3600+900},hor=3*3600;double*S=malloc(np*8);
 for(int o=part;o<nci;o+=parts){memset(S,0,np*8);double y=ci[2*o],x=ci[2*o+1],cs=cos(y*M_PI/180);
  for(int k=0;k<3;k++){for(long i=0;i<ns;i++)arr[i]=1000000000;memset(tb,0,nt);memset(rode,0,ns);int t0=T[k];
   for(long i=0;i<ns;i++){double a=(s[2*i]-y)*111.2,b=(s[2*i+1]-x)*111.32*cs;if(fabs(a)<1&&fabs(b)<1){double d=hypot(a,b);if(d<1)arr[i]=t0+d*1040;}}
   for(long i=first[t0/60];i<nc&&c[i].d<t0+hor;i++){C*e=c+i;if(!tb[e->t]){if(!(e->f&1)||arr[e->a]+(rode[e->a]?120:0)>e->d)continue;tb[e->t]=1;}
    if((e->f&2)&&e->e<arr[e->b]){arr[e->b]=e->e;rode[e->b]=1;for(int z=fi[e->b];z<fi[e->b+1];z++){int w=f[2*z],a=e->e+f[2*z+1];if(a<arr[w]){arr[w]=a;rode[w]=0;}}}}
   for(int j=0;j<np;j++){double b=hypot((q[2*j]-y)*111.2,(q[2*j+1]-x)*111.32*cs)*1040;if(b>hor)b=hor;for(int z=pi_[j];z<pi_[j+1];z++){double a=arr[p[2*z]]+p[2*z+1]-t0;if(a<b)b=a;}S[j]+=b;}}
  for(int j=0;j<np;j++)if(S[j]/3<hor-1)printf("%d %d %.1f\n",o,j,S[j]/180);fflush(stdout);}
}
