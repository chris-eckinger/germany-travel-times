// Summits of a travel-time map: every local best, how many minutes it stands out (prominence) and how many tiles it rules.
//     summits TILES LINKS values.f32 order.i32 start.i32 link.i32 out.bin   (order: tiles by value, start/link: neighbours)
#include <stdio.h>
#include <stdlib.h>
static int *up; static int find(int a){while(up[a]!=a){up[a]=up[up[a]];a=up[a];}return a;}
static void *get(const char *p,size_t n){void *m=malloc(n);FILE *f=fopen(p,"rb");if(!f||fread(m,1,n,f)!=n)exit(1);fclose(f);return m;}
int main(int c,char **v){int n=atoi(v[1]);long k=atol(v[2]);float *t=get(v[3],4L*n);int *o=get(v[4],4L*n),*s=get(v[5],4L*(n+1)),*l=get(v[6],4*k);
 up=malloc(4L*n);int *size=malloc(4L*n),*low=malloc(4L*n);for(int i=0;i<n;i++)up[i]=-1;FILE *f=fopen(v[7],"wb");
 for(int i=0;i<n;i++){int a=o[i];up[a]=a;size[a]=1;low[a]=a;for(int j=s[a];j<s[a+1];j++){int b=l[j];if(up[b]<0)continue;int x=find(a),y=find(b);if(x==y)continue;
   if(t[low[x]]<t[low[y]]||(t[low[x]]==t[low[y]]&&low[x]<low[y])){int z=x;x=y;y=z;} /* x is the worse one: it ends here */
   if(low[x]!=a||size[x]>1){float r[4]={low[x],t[a]-t[low[x]],size[x],a};fwrite(r,4,4,f);}
   up[x]=y;size[y]+=size[x];}}
 for(int i=0;i<n;i++)if(up[i]==i){float r[4]={low[i],1e9,size[i],-1};fwrite(r,4,4,f);}fclose(f);return 0;}
