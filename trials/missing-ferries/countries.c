#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
/* times with and without the missing ferries, places within 60 km */
typedef struct{int d,e,a,b,t,f;}C;
static void*rd(const char*W,const char*p,long*n){char b[300];sprintf(b,"%s/%s",W,p);FILE*f=fopen(b,"rb");fseek(f,0,2);*n=ftell(f);rewind(f);void*x=malloc(*n+8);if(fread(x,1,*n,f)!=*n)exit(1);fclose(f);return x;}
int main(int z_,char**v){long n;const char*K=v[1],*E=v[2];int part=atoi(v[3]),parts=atoi(v[4]);C*c=rd(K,"c.bin",&n);long nc=n/sizeof(C);int*fi=rd(K,"fi.bin",&n);long ns=n/4-1;int*f=rd(K,"f.bin",&n),*pi_=rd(K,"pi.bin",&n);long np=n/4-1;int*p=rd(K,"p.bin",&n);double*q=rd(K,"q.bin",&n);int*gi=rd(E,"gi.bin",&n),*g=rd(E,"g.bin",&n),*use=rd(E,"use.bin",&n);
 int nt=0;for(long i=0;i<nc;i++)if(c[i].t>=nt)nt=c[i].t+1;long*first=malloc(3000*8);{long i=0;for(int m=0;m<3000;m++){while(i<nc&&c[i].d<m*60)i++;first[m]=i;}}
 int*arr=malloc(ns*4),*by=malloc(ns*4),*tb=malloc(nt*4);char*rode=malloc(ns);int T[3]={7*3600+600,11*3600+1500,16*3600+900},hor=3*3600+1800;float*S=malloc(np*8);int*B=malloc(np*4);
 for(int o=0;o<np;o++){if(!use[o]||o%parts!=part)continue;memset(S,0,np*8);for(int j=0;j<np;j++)B[j]=-1;
  for(int k=0;k<3;k++)for(int h=0;h<2;h++){for(int s=0;s<ns;s++){arr[s]=1000000000;by[s]=-1;}memset(tb,-1,nt*4L);memset(rode,0,ns);int t0=T[k];
   #define REACH(s_,t_,r_,y_) do{int s=s_,a=t_;if(a<arr[s]){arr[s]=a;rode[s]=r_;by[s]=y_;}}while(0)
   for(int z=pi_[o];z<pi_[o+1];z++)REACH(p[2*z],t0+p[2*z+1],0,-1);
   if(h)for(int z=pi_[o];z<pi_[o+1];z++){int s1=p[2*z];for(int x=gi[s1];x<gi[s1+1];x++)REACH(g[3*x],t0+p[2*z+1]+g[3*x+1],0,g[3*x+2]);}
   for(long i=first[t0/60];i<nc&&c[i].d<t0+hor;i++){C*e=c+i;if(tb[e->t]==-1){if(!(e->f&1)||arr[e->a]+(rode[e->a]?120:0)>e->d)continue;tb[e->t]=by[e->a]<0?-2:by[e->a];}
    if((e->f&2)&&e->e<arr[e->b]){int y=tb[e->t]==-2?-1:tb[e->t];REACH(e->b,e->e,1,y);for(int x=fi[e->b];x<fi[e->b+1];x++)REACH(f[2*x],e->e+f[2*x+1],0,y);if(h)for(int x=gi[e->b];x<gi[e->b+1];x++)REACH(g[3*x],e->e+g[3*x+1],0,g[3*x+2]);}}
   for(int j=0;j<np;j++){if(fabs(q[2*j]-q[2*o])>.55)continue;double d=hypot((q[2*j]-q[2*o])*111.2,(q[2*j+1]-q[2*o+1])*111.32*cos(q[2*o]*M_PI/180));if(j==o||d>60)continue;double y=d*1040;if(y>hor)y=hor;int w=-1;for(int z=pi_[j];z<pi_[j+1];z++){int a=arr[p[2*z]]+p[2*z+1]-t0;if(a<y)y=a,w=by[p[2*z]];}S[2*j+h]+=y;if(h&&w>=0)B[j]=w;}}
  for(int j=0;j<np;j++)if(S[2*j]>0)printf("%d %d %.1f %.1f %d\n",o,j,S[2*j]/180,S[2*j+1]/180,B[j]);}
}
