// tog <n stations> <deadline s> <groups.bin> <size> <out>: per meeting place and group the minutes on the way and the minutes alone
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef int I; static void*rd(const char*f,long*b){FILE*q=fopen(f,"rb");fseek(q,0,2);*b=ftell(q);rewind(q);void*p=malloc(*b+4);fread(p,1,*b,q);fclose(q);return p;}
int main(int c,char**v){long b;int n=atoi(v[1]),T=atoi(v[2]),k=atoi(v[4]);I*H=rd("hops.bin",&b);long nh=b/24;I*F=rd("feet.bin",&b);long nf=b/12;I*C=rd("cand.bin",&b);int nc=b/4;I*G=rd(v[3],&b);long ng=b/4/k;
 I*fo=calloc(n+2,4);for(long i=0;i<nf;i++)fo[F[3*i]+1]++;for(int i=0;i<n;i++)fo[i+1]+=fo[i];
 int mt=0;for(long i=0;i<nh;i++)if(H[6*i+4]>mt)mt=H[6*i+4];
 float*O=malloc(4L*nc*ng*2);
 #pragma omp parallel
 {I*D=malloc(4*n),*S=malloc(4*n),*R=malloc(4*(mt+1)),*N=malloc(4*nh),*M=malloc(4*nh);char*mk=calloc(nh,1);
 #pragma omp for schedule(dynamic,4)
 for(int m=0;m<nc;m++){memset(D,0xff,4*n);memset(R,0xff,4*(mt+1));int g=C[m];
  D[g]=T+180;S[g]=-1;for(int f=fo[g];f<fo[g+1];f++){D[F[3*f+1]]=T+180-F[3*f+2];S[F[3*f+1]]=-1;}
  for(long i=0;i<nh;i++){I*h=H+6*i;if(h[3]>T)continue;I x=R[h[4]],w=h[1];int ok=x>=0;I nx=x;if(!ok&&(h[5]&2)&&D[w]>=0&&h[3]+180<=D[w]){ok=1;nx=S[w];}
   if(!ok)continue;N[i]=nx;R[h[4]]=i;I u=h[0];if((h[5]&1)&&h[2]>D[u]){D[u]=h[2];S[u]=i;for(int f=fo[u];f<fo[u+1];f++){I y=F[3*f+1],d=h[2]-F[3*f+2];if(d>D[y]){D[y]=d;S[y]=i;}}}}
  for(long q=0;q<ng;q++){double tot=0,al=0;int bad=0;I*e=G+q*k;
   for(int a=0;a<k;a++){I s=C[e[a]];if(s==g)continue;if(D[s]<0){bad=1;break;}}
   if(bad){O[2*(m*ng+q)]=O[2*(m*ng+q)+1]=1e9;continue;}
   for(int a=0;a<k;a++){I s=C[e[a]];if(s==g||S[s]<0)continue;for(I i=S[s];i>=0;i=N[i])mk[i]++;}
   for(int a=0;a<k;a++){I s=C[e[a]];if(s==g||S[s]<0)continue;double t=T-D[s];tot+=t;I i=S[s];while(i>=0&&mk[i]<2)i=N[i];al+=i<0?t:H[6*i+2]-D[s];}
   for(int a=0;a<k;a++){I s=C[e[a]];if(s==g||S[s]<0)continue;for(I i=S[s];i>=0;i=N[i])mk[i]=0;}
   O[2*(m*ng+q)]=tot/60/k;O[2*(m*ng+q)+1]=al/60/k;}}}
 FILE*o=fopen(v[5],"wb");fwrite(O,4,2L*nc*ng,o);fclose(o);}
