#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
/* stdin: x y per line (metres, ko grid). stdout binary: float minutes to every station, mean over 8 moments, for each line */
typedef struct{int d,e,a,b,t,l,f;}C;
static void*rd(const char*W,const char*p,long*n){char b[300];sprintf(b,"%s/%s",W,p);FILE*f=fopen(b,"rb");fseek(f,0,2);*n=ftell(f);rewind(f);void*x=malloc(*n+8);if(fread(x,1,*n,f)!=*n)exit(1);fclose(f);return x;}
int main(int z_,char**v){long n;const char*K=v[1];C*c=rd(K,"c.bin",&n);long nc=n/sizeof(C);int*fi=rd(K,"fi.bin",&n);long ns=n/4-1;int*f=rd(K,"f.bin",&n);double*s=rd(v[2],"s.bin",&n);int hor=atoi(v[3])*60;
 int nt=0;for(long i=0;i<nc;i++)if(c[i].t>=nt)nt=c[i].t+1;long*first=malloc(3000*8);{long i=0;for(int m=0;m<3000;m++){while(i<nc&&c[i].d<m*60)i++;first[m]=i;}}
 int*arr=malloc(ns*4);char*tb=malloc(nt),*rode=malloc(ns);float*S=malloc(ns*4);double x,y;
 while(scanf("%lf %lf",&x,&y)==2){memset(S,0,ns*4);
  for(int k=0;k<8;k++){int t0=(7*60+7+k*97)*60;memset(tb,0,nt);memset(rode,0,ns);for(int i=0;i<ns;i++){double d=hypot(s[2*i]-x,s[2*i+1]-y);arr[i]=d<1500?t0+d*1.04:1000000000;}
   for(long i=first[t0/60];i<nc&&c[i].d<t0+hor;i++){C*e=c+i;if(!tb[e->t]){if(!(e->f&1)||arr[e->a]+(rode[e->a]?120:0)>e->d)continue;tb[e->t]=1;}
    if((e->f&2)&&e->e<arr[e->b]){arr[e->b]=e->e;rode[e->b]=1;for(int q=fi[e->b];q<fi[e->b+1];q++)if(e->e+f[2*q+1]<arr[f[2*q]]){arr[f[2*q]]=e->e+f[2*q+1];rode[f[2*q]]=0;}}}
   for(int i=0;i<ns;i++){int m=arr[i]-t0;if(m>hor)m=hor;S[i]+=m/480.f;}}
  fwrite(S,4,ns,stdout);fflush(stdout);}
}
