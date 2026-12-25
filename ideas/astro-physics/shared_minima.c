// How many "smaller of two" steps does a block of 128 tiles need when equal partial results are worked out once?
// Greedy: the pair (stop a, stop b, difference of the walks) that most tiles share is replaced by a new row, again and again.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <fcntl.h>
#include <sys/mman.h>
typedef struct{int a,b,d,t;}P;static int cmp(const void*x,const void*y){return memcmp(x,y,12);}
int main(int c,char**v){int fd=open(v[1],O_RDONLY);char*m=mmap(0,84422780,PROT_READ,MAP_PRIVATE,fd,0);int*off=(int*)(m+12953048),*st=(int*)(m+19429448);unsigned short*se=(unsigned short*)(m+62758336);
int R=atoi(v[2]);int n=1619098;long brute=0,shared=0,tiles=0,rows=0;static int s[128][64],w[128][64],k[128];static P p[2000000];
for(int B=0;B+128<=n;B+=128*atoi(v[3])){for(int i=0;i<128;i++){k[i]=0;for(int e=off[B+i];e<off[B+i+1]&&k[i]<64;e++){s[i][k[i]]=st[e];w[i][k[i]++]=(se[e]+R/2)/R;}brute+=k[i]?k[i]:0;tiles++;}
 int next=100000000;for(;;){int q=0;for(int i=0;i<128;i++)for(int x=0;x<k[i];x++)for(int y=0;y<k[i];y++)if(s[i][x]<s[i][y])p[q++]=(P){s[i][x],s[i][y],w[i][y]-w[i][x],i};
  qsort(p,q,sizeof(P),cmp);int best=0,at=0;for(int i=0;i<q;){int j=i;while(j<q&&!memcmp(p+i,p+j,12))j++;if(j-i>best){best=j-i;at=i;}i=j;}
  if(best<2)break;P z=p[at];shared+=1;rows++;next++;for(int i=0;i<128;i++){int x=-1,y=-1;for(int e=0;e<k[i];e++){if(s[i][e]==z.a)x=e;if(s[i][e]==z.b)y=e;}if(x<0||y<0||w[i][y]-w[i][x]!=z.d)continue;s[i][x]=next;k[i]--;s[i][y]=s[i][k[i]];w[i][y]=w[i][k[i]];}}
 for(int i=0;i<128;i++)shared+=k[i];}
printf("walks rounded to %d s: %.2f steps per tile one by one, %.2f shared (%.0f%%), %.1f extra rows per block\n",R,(double)brute/tiles,(double)shared/tiles,100.*shared/brute,rows*128./tiles);}
