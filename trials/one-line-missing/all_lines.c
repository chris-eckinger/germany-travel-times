/* Takes out one line after another and works out how much longer journeys get.
   all_lines <folder> <starting places> <part> <parts> <number of most used lines>; every 15th of the others is tried too.
   Out: rank by use, line, share of journeys using it, minutes lost over all journeys, minutes lost at the worst start, starts that use it */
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
 int O=atoi(v[2]),part=atoi(v[3]),parts=atoi(v[4]),TOP=atoi(v[5]),hor=5*3600;srand(7);
 int*org=malloc(O*4);double tot=0;for(int i=0;i<np;i++)tot+=q[3*i+2];
 for(int i=0;i<O;i++){double r=tot*((i+.5)/O);int j=0;while((r-=q[3*j+2])>0&&j<np-1)j++;org[i]=j;}
 int times[4]={7*3600+600,11*3600+1500,16*3600+900,20*3600+2100};int NQ=O*4;
 double*use=calloc(nl,8);unsigned char*seen=calloc(nl,NQ);float*base=malloc((long)NQ*np*4);
 for(int k=0;k<NQ;k++){int o=org[k/4],t0=times[k%4];run(o,t0,-1,hor);double sw=0;
  float*B=base+(long)k*np;static double*w;if(!w)w=malloc(np*8);
  for(int j=0;j<np;j++){double d=hypot(q[3*j]-q[3*o],q[3*j+1]-q[3*o+1])/1000;w[j]=(j==o||d>120)?0:q[3*j+2]*exp(-d/25);sw+=w[j];}
  for(int j=0;j<np;j++){B[j]=hor;if(!w[j])continue;int m=t0+hor,bs=-1;for(int z=pi_[j];z<pi_[j+1];z++){int a=arr[p[2*z]]+p[2*z+1];if(a<m){m=a;bs=p[2*z];}}
   double dd=hypot(q[3*j]-q[3*o],q[3*j+1]-q[3*o+1])*1.3/1.25;if(dd<m-t0){B[j]=dd;continue;}B[j]=m-t0;
   int g=0;while(bs>=0&&g++<60){int x=par[bs];if(x==-1)break;if(x<-1){bs=-2-x;continue;}int l=c[x].l;use[l]+=w[j]/sw;seen[l*(long)NQ+k]=1;bs=c[tc[x]].a;}}}
 int*ord=malloc(nl*4);int m=0;for(int l=0;l<nl;l++)if(use[l]>0)ord[m++]=l;
 for(int i=1;i<m;i++){int x=ord[i],j=i;while(j&&use[ord[j-1]]<use[x]){ord[j]=ord[j-1];j--;}ord[j]=x;}
 fprintf(stderr,"%d lines used\n",m);
 for(int i=0;i<m;i++){int l=ord[i];int take=i<TOP||(i-TOP)%15==0;if(!take||i%parts!=part)continue;double loss=0,big=0;int nq=0;
  for(int k=0;k<NQ;k++)if(seen[l*(long)NQ+k]){nq++;int o=org[k/4],t0=times[k%4];run(o,t0,l,hor);double s=0,sw=0;
   for(int j=0;j<np;j++){double d=hypot(q[3*j]-q[3*o],q[3*j+1]-q[3*o+1])/1000;double w=(j==o||d>120)?0:q[3*j+2]*exp(-d/25);sw+=w;if(!w)continue;double y=d*1000*1.3/1.25;if(y>hor)y=hor;
    for(int z=pi_[j];z<pi_[j+1];z++){int a=arr[p[2*z]]+p[2*z+1]-t0;if(a<y)y=a;}double e=y-base[(long)k*np+j];if(e>0)s+=w*e;}
   loss+=s/sw/60;if(s/sw/60>big)big=s/sw/60;}
  printf("%d %d %.5f %.6f %.3f %d\n",i,l,use[l]/NQ,loss/NQ,big,nq);fflush(stdout);}
}
