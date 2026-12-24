// split IN OUT MODE: writes an unpacked region file again with only some of its rides. MODE: 0 all, 1..4 those that run on that kind of day (weekday, Friday,
// Saturday, Sunday), 5 those that do not run on a weekday, 6 weekday rides that start from 1 to 4 o'clock, 7 weekday without these.
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
enum { CHANGE, FOOT_N, FOOT_TO, FOOT_SEC, PAIRS, EDGE_N, EDGE_TO, EDGE_RIDE, LEN, FIRST, MODE_, NPROF, NTRIPS, RANK, FLAGS, RIDE, DWELL, START, PROF, MASK, GLOBAL, SECTIONS };
static uint32_t num(const uint8_t **p){uint32_t v=0;int s=0;for(;;){uint32_t b=*(*p)++;v|=(b&127)<<s;if(b<128)return v;s+=7;}}
static int32_t sig(const uint8_t **p){uint32_t v=num(p);return (int32_t)(v>>1)^-(int32_t)(v&1);}
typedef struct{uint8_t *d;size_t n,cap;}Buf;static Buf out[SECTIONS];
static void byte(int s,uint8_t b){Buf *o=&out[s];if(o->n==o->cap){o->cap=o->cap*2+4096;o->d=realloc(o->d,o->cap);}o->d[o->n++]=b;}
static void put(int s,uint32_t v){while(v>127){byte(s,(v&127)|128);v>>=7;}byte(s,v);}
static void puts_(int s,int32_t v){put(s,((uint32_t)v<<1)^(uint32_t)(v>>31));}
int main(int c,char **a){
  FILE *f=fopen(a[1],"rb");fseek(f,0,SEEK_END);long size=ftell(f);rewind(f);uint8_t *d=malloc(size+16);if(fread(d,1,size,f)!=(size_t)size)return 1;fclose(f);int mode=atoi(a[3]);
  int32_t *h=(int32_t*)d;if(h[0]!=0x33545447)return 2;const int32_t *off=h+21;
#define S(k) (d+off[k])
  long end[SECTIONS];for(int k=0;k<SECTIONS;k++)end[k]=k+1<SECTIONS?off[k+1]:size;
  for(int k=0;k<SECTIONS;k++)if(k<LEN||k==GLOBAL)for(long i=off[k];i<end[k];i++)byte(k,d[i]);
  const uint8_t *len=S(LEN),*first=S(FIRST),*mo=S(MODE_),*np=S(NPROF),*nt=S(NTRIPS),*rank=S(RANK),*fl=S(FLAGS),*ride=S(RIDE),*dw=S(DWELL),*st=S(START),*pr=S(PROF),*ma=S(MASK);
  int32_t from=0,lastfrom=0;long kept=0,all=0,keptpat=0,hops=0,allhops=0;int L=h[4]+2;int32_t *rk=malloc(4*L);
  for(int p=0;p<h[3];p++){
    int length=num(&len);from+=sig(&first);int unit=*mo&4?60:1;const uint8_t *r0=rank;for(int i=0;i<length;i++)rk[i]=num(&rank);(void)r0;const uint8_t *f0=fl;fl+=length;
    int profs=num(&np);int32_t *R=malloc(4L*profs*length+4),*W=malloc(4L*profs*length+4);
    int32_t *cr=calloc(length,4),*cw=calloc(length,4);
    for(int q=0;q<profs;q++)for(int i=0;i<length;i++){cr[i]+=sig(&ride);if(i)cw[i]+=sig(&dw);R[(long)q*length+i]=cr[i];W[(long)q*length+i]=cw[i];}
    int trips=num(&nt),seen=0,begin=0;int32_t *T=malloc(8L*trips+8);int *map=malloc(4L*profs+4),*order=malloc(4L*profs+4);for(int q=0;q<profs;q++)map[q]=-1;int k=0,used=0;uint8_t *M=malloc(trips+1);
    for(int t=0;t<trips;t++){begin+=num(&st);uint32_t back=num(&pr);int w=back?seen-(int)back:seen++;uint8_t m=*ma++;long sec=(long)begin*unit%86400;int night=sec>=3600&&sec<14400;
      int keep=mode==0||(mode<=4&&(m>>(mode-1)&1))||(mode==5&&!(m&1))||(mode==6&&(m&1)&&night)||(mode==7&&(m&1)&&!night);all++;allhops+=length;
      if(!keep)continue;T[2*k]=begin;T[2*k+1]=w;M[k++]=mode==5||mode==0?m:mode<=4?1<<(mode-1):1;}
    kept+=k;hops+=(long)k*length;
    if(k){keptpat++;put(LEN,length);puts_(FIRST,from-lastfrom);lastfrom=from;byte(MODE_,mo[0]);for(int i=0;i<length;i++){put(RANK,rk[i]);byte(FLAGS,f0[i]);}put(NTRIPS,k);int b=0;
      for(int t=0;t<k;t++){put(START,T[2*t]-b);b=T[2*t];int w=T[2*t+1];if(map[w]<0){map[w]=used;order[used++]=w;put(PROF,0);}else put(PROF,used-map[w]);byte(MASK,M[t]);}
      put(NPROF,used);memset(cr,0,4*length);memset(cw,0,4*length);
      for(int q=0;q<used;q++)for(int i=0;i<length;i++){int32_t r=R[(long)order[q]*length+i],w=W[(long)order[q]*length+i];puts_(RIDE,r-cr[i]);cr[i]=r;if(i){puts_(DWELL,w-cw[i]);cw[i]=w;}}}
    mo++;free(R);free(W);free(cr);free(cw);free(T);free(map);free(order);free(M);}
  FILE *o=fopen(a[2],"wb");int32_t H[42];memcpy(H,d,168);if(mode){H[3]=keptpat;for(int k=0;k<4;k++)if(mode>4||k!=mode-1)H[9+k]=H[13+k]=H[17+k]=0;}
  long at=168;for(int k=0;k<SECTIONS;k++){H[21+k]=at;at+=(out[k].n+3)/4*4;}fwrite(H,1,168,o);const uint8_t zero[4]={0};for(int k=0;k<SECTIONS;k++){fwrite(out[k].d,1,out[k].n,o);fwrite(zero,1,(4-out[k].n%4)%4,o);}fclose(o);
  printf("%ld %ld %ld %d %ld %ld",kept,all,keptpat,h[3],hops,allhops);for(int k=0;k<SECTIONS;k++)printf(" %zu",out[k].n);puts("");return 0;}
