#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <zlib.h>
static int*rd(FILE*f,long n){int*x=malloc(4*n+64);if(fread(x,4,n,f)!=(size_t)n)exit(1);return x;}
int main(int c,char**v){int U=atoi(v[2]);FILE*f=fopen(v[1],"rb");int*h=rd(f,4);int*split=rd(f,h[0]);rd(f,2l*h[2]);rd(f,2l*h[0]);int*Co=rd(f,h[0]+1),*Cs=rd(f,Co[h[0]]),*Ct=rd(f,Co[h[0]]);int NS=7*h[1];rd(f,2l*NS);int*So=rd(f,NS+1),*Ss=rd(f,So[NS]),*St=rd(f,So[NS]);
 long tot=0,walks=0;int P=20000,s=0;for(int p=0;p<h[0];p+=P){long T=0,E=0,A=0;static unsigned char cnt[200000];unsigned char*code=malloc(4000000);unsigned*fr=malloc(4000000),*st=malloc(16000000);int rec[256],k=0,last=0;
  for(int i=p;i<p+P&&i<h[0];i++){int a=split[i]?s:i,b=split[i]?s+7:i+1;int*O=split[i]?So:Co,*S=split[i]?Ss:Cs,*W=split[i]?St:Ct;if(split[i])s+=7;for(;a<b;a++){cnt[T++]=O[a+1]-O[a];int w=0;for(int e=O[a];e<O[a+1];e++){int q=S[e],j=0;while(j<k&&rec[j]!=q)j++;if(j==k){int d=q-last;fr[A++]=d<0?-2*d-1:2*d;last=q;if(k<250)k++;j=k-1;code[E]=255;}else code[E]=j;for(;j>0;j--)rec[j]=rec[j-1];rec[0]=q;int z=(W[e]+U/2)/U,d=z-w;w=z;st[E++]=d<0?-2*d-1:2*d;}}}
  long L=T+E+3*A+3*E;unsigned char*b=malloc(L),*q=b;memcpy(q,cnt,T);q+=T;memcpy(q,code,E);q+=E;for(int y=0;y<3;y++)for(long i=0;i<A;i++)*q++=fr[i]>>8*y;for(int y=0;y<3;y++)for(long i=0;i<E;i++)*q++=st[i]>>8*y;uLongf o=compressBound(L);unsigned char*z=malloc(o);compress2(z,&o,b,L,9);tot+=o;walks+=E;free(b);free(z);free(code);free(fr);free(st);}
 printf("format of the always-on page, unit %d s: %.2f MB, %.2f bits per walk, %ld walks\n",U,tot/1e6,8.*tot/walks,walks);}
