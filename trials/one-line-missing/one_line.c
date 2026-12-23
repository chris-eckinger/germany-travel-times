/* One line taken out: minutes per journey with and without it, for every place within so many km. one_line <folder> <line> <km> */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef struct{int d,e,a,b,t,l,f;}C;
static void*rd(const char*p,long*n){FILE*f=fopen(p,"rb");fseek(f,0,2);*n=ftell(f);rewind(f);void*x=malloc(*n);if(fread(x,1,*n,f)!=*n)exit(1);fclose(f);return x;}
#define INF 1000000000
static C*c;static int*fi,*f,*pi_,*p;static double*q;static long nc,ns,np,nt,nl;
static int*arr,*tb,*sj,*par,*tc;/* par: conn that reached station (>=0), -1 start, -2-s walk from s */
static long*first;
static void run(int o,int t0,int ban,int hor){
 for(int s=0;s<ns;s++){arr[s]=INF;par[s]=-1;}memset(tb,-1,nt*4);
 for(int k=pi_[o];k<pi_[o+1];k++){int s=p[2*k],a=t0+p[2*k+1];if(a<arr[s])arr[s]=a;}
 for(long i=first[t0/60];i<nc&&c[i].d<t0+hor;i++){C*x=c+i;if(x->l==ban)continue;
  if(tb[x->t]<0){if(!(x->f&1))continue;int g=arr[x->a];if(g>=INF)continue;if(par[x->a]!=-1)g+=(par[x->a]>=0)?120:0;if(g>x->d)continue;tb[x->t]=i;}
  if((x->f&2)&&x->e<arr[x->b]){arr[x->b]=x->e;par[x->b]=i;
   for(int k=fi[x->b];k<fi[x->b+1];k++){int s=f[2*k],a=x->e+f[2*k+1];if(a<arr[s]){arr[s]=a;par[s]=-2-x->b;}}}
  tc[i]=tb[x->t];}
}
int main(int n_,char**v){long n;const char*W=v[1];char b[300];
#define L(x) (sprintf(b,"%s/%s",W,x),rd(b,&n))
 c=L("c.bin");nc=n/sizeof(C);fi=L("fi.bin");ns=n/4-1;f=L("f.bin");pi_=L("pi.bin");np=n/4-1;p=L("p.bin");q=L("q.bin");
 for(long i=0;i<nc;i++){if(c[i].t>=nt)nt=c[i].t+1;if(c[i].l>=nl)nl=c[i].l+1;}
 arr=malloc(ns*4);par=malloc(ns*4);tb=malloc(nt*4);tc=malloc(nc*4);first=malloc(3000*8);{long i=0;for(int m=0;m<3000;m++){while(i<nc&&c[i].d<m*60)i++;first[m]=i;}}
 int ban=atoi(v[2]),hor=5*3600;double R=atof(v[3])*1000;
 /* middle of the line */ double mx=0,my=0;long m=0;int*near=calloc(np,4);
 char*on=calloc(ns,1);for(long i=0;i<nc;i++)if(c[i].l==ban)on[c[i].a]=on[c[i].b]=1;
 for(int j=0;j<np;j++)for(int z=pi_[j];z<pi_[j+1];z++)if(on[p[2*z]])near[j]=1;
 for(int j=0;j<np;j++)if(near[j]){mx+=q[3*j];my+=q[3*j+1];m++;}mx/=m;my/=m;
 int times[4]={7*3600+600,11*3600+1500,16*3600+900,20*3600+2100};float*B=malloc(np*4);
 for(int o=0;o<np;o++){if(hypot(q[3*o]-mx,q[3*o+1]-my)>R)continue;double S0=0,S1=0,W=0;
  for(int k=0;k<4;k++)for(int h=0;h<2;h++){run(o,times[k],h?ban:-1,hor);
   for(int j=0;j<np;j++){double d=hypot(q[3*j]-q[3*o],q[3*j+1]-q[3*o+1])/1000;if(j==o||d>120)continue;double w=q[3*j+2]*exp(-d/25),y=d*1040;if(y>hor)y=hor;
    for(int z=pi_[j];z<pi_[j+1];z++){int a=arr[p[2*z]]+p[2*z+1]-times[k];if(a<y)y=a;}if(h)S1+=w*y;else S0+=w*y,W+=w;}}
  printf("%d %.3f %.3f %d\n",o,S0/W/60,S1/W/60,near[o]);}
}
