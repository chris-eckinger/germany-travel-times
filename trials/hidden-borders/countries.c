#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
/* mean time between places up to 40 km apart, box by box; a journey may leave the box by up to 90 km */
typedef struct{int d,e,a,b,t,f;}C;
static void*rd(const char*W,const char*p,long*n){char b[300];sprintf(b,"%s/%s",W,p);FILE*f=fopen(b,"rb");fseek(f,0,2);*n=ftell(f);rewind(f);void*x=malloc(*n+8);if(fread(x,1,*n,f)!=*n)exit(1);fclose(f);return x;}
int main(int c_,char**v){long n;C*c=rd(v[1],"c.bin",&n);long nc=n/sizeof(C);int*fi=rd(v[1],"fi.bin",&n);long ns=n/4-1;int*f=rd(v[1],"f.bin",&n);int*pi_=rd(v[1],"pi.bin",&n);long np=n/4-1;int*p=rd(v[1],"p.bin",&n);double*s=rd(v[1],"s.bin",&n),*q=rd(v[1],"q.bin",&n);
 int part=atoi(v[2]),parts=atoi(v[3]),nt=0;for(long i=0;i<nc;i++)if(c[i].t>=nt)nt=c[i].t+1;
 int*arr=malloc(ns*4),*tb=malloc(nt*4);char*rode=malloc(ns);C*k=malloc(nc*sizeof(C));long*first=malloc(2000*8);
 int T[6]={7*3600+600,9*3600+1500,11*3600+2400,14*3600+300,16*3600+1200,18*3600+2100};int hor=4*3600,box=0;
 for(double y=34;y<72;y+=1)for(double x=-12;x<32;x+=1.5){int m=0;for(int j=0;j<np;j++)if(q[2*j]>=y&&q[2*j]<y+1&&q[2*j+1]>=x&&q[2*j+1]<x+1.5)m++;if(!m||box++%parts!=part)continue;
  double my=.81,mx=90/(111.32*cos((y+.5)*M_PI/180));char*in=calloc(ns,1);for(long i=0;i<ns;i++)in[i]=s[2*i]>y-my&&s[2*i]<y+1+my&&s[2*i+1]>x-mx&&s[2*i+1]<x+1.5+mx;
  long nk=0;for(long i=0;i<nc;i++)if(in[c[i].a]&&in[c[i].b])k[nk++]=c[i];{long i=0;for(int z=0;z<2000;z++){while(i<nk&&k[i].d<z*60)i++;first[z]=i;}}
  int*tid=malloc(nt*4);memset(tid,-1,nt*4L);int tt=0;for(long i=0;i<nk;i++){if(tid[k[i].t]<0)tid[k[i].t]=tt++;k[i].t=tid[k[i].t];}free(tid);
  for(int o=0;o<np;o++){if(!(q[2*o]>=y&&q[2*o]<y+1&&q[2*o+1]>=x&&q[2*o+1]<x+1.5))continue;int J[4000],g=0;double S[4000];
   for(int j=0;j<np;j++){if(j==o||fabs(q[2*j]-q[2*o])>.37)continue;double dy=(q[2*j]-q[2*o])*111.2,dx=(q[2*j+1]-q[2*o+1])*111.32*cos((q[2*j]+q[2*o])*M_PI/360),d=hypot(dx,dy);if(d>4&&d<40&&g<4000){J[g]=j;S[g++]=0;}}
   for(int h=0;h<6;h++){for(long i=0;i<ns;i++)arr[i]=1000000000;memset(tb,0,tt*4L);memset(rode,0,ns);int t0=T[h];
    for(int z=pi_[o];z<pi_[o+1];z++)arr[p[2*z]]=t0+p[2*z+1];
    for(long i=first[t0/60];i<nk&&k[i].d<t0+hor;i++){C*e=k+i;if(!tb[e->t]){if(!(e->f&1)||arr[e->a]+(rode[e->a]?120:0)>e->d)continue;tb[e->t]=1;}
     if((e->f&2)&&e->e<arr[e->b]){arr[e->b]=e->e;rode[e->b]=1;for(int z=fi[e->b];z<fi[e->b+1];z++){int w=f[2*z],a=e->e+f[2*z+1];if(a<arr[w]){arr[w]=a;rode[w]=0;}}}}
    for(int a=0;a<g;a++){int j=J[a];double dy=(q[2*j]-q[2*o])*111.2,dx=(q[2*j+1]-q[2*o+1])*111.32*cos((q[2*j]+q[2*o])*M_PI/360);double b=hypot(dx,dy)*1040;if(b>hor)b=hor;for(int z=pi_[j];z<pi_[j+1];z++){double w=arr[p[2*z]]+p[2*z+1]-t0;if(w<b)b=w;}S[a]+=b;}}
   for(int a=0;a<g;a++)printf("%d %d %.1f\n",o,J[a],S[a]/360);}
  free(in);fprintf(stderr,"%g %g %d places %ld rides\n",y,x,m,nk);}
}
