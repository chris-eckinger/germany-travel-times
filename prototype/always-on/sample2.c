// sampled usage: sample <base> <partfile> <y> <t> <m> <per region> <seed> <out> <procs>
#include "engp.c"
#include "host.h"
#include <sys/wait.h>
#include <unistd.h>
#include <sys/mman.h>
int main(int c,char**v){load_base(v[1]);size_t n;int32_t*part=rd(v[1],v[2],&n,4);int k=0;for(size_t i=0;i<n;i++)if(part[i]>=k)k=part[i]+1;
 int tb[3];char p[600];for(int i=0;i<3;i++){int j;for(j=0;j<i;j++)if(!strcmp(v[3+i],v[3+j]))break;if(j<i){tb[i]=tb[j];continue;}snprintf(p,600,"%s/%s",v[1],v[3+i]);Day d=load_day(p);tb[i]=load_table_(&d,0,262144);}
 if(choose_days(tb[0],tb[1],tb[2]))return 1;int per=atoi(v[6]);srand48(atoi(v[7]));int procs=atoi(v[9]);
 size_t W=0;for(int d=0;d<3;d++){copy_base[d]=W-day_copies[d].first;W+=day_copies[d].end-day_copies[d].first;}fprintf(stderr,"window %zu\n",W);
 int32_t*rt=malloc(4*NT);double*cum=malloc(8*(NT+1));int32_t*cnt=calloc(k,4),*list=malloc(4*NT);for(size_t t=0;t<NT;t++){rt[t]=TO[t]<TO[t+1]?part[TS[TO[t]]]:-1;if(rt[t]>=0)cnt[rt[t]]++;}
 int32_t*off=calloc(k+1,4);for(int r=0;r<k;r++)off[r+1]=off[r]+cnt[r];int32_t*nx=malloc(4*k);memcpy(nx,off,4*k);for(size_t t=0;t<NT;t++)if(rt[t]>=0)list[nx[rt[t]]++]=t;
 int nq=0;int32_t*Q=malloc(4*k*per);for(int j=0;j<per;j++)for(int r=0;r<k;r++){int32_t pick=list[off[r]+(int)(drand48()*cnt[r])];if(j%2==0){for(int z=0;z<400;z++){int32_t q=list[off[r]+(int)(drand48()*cnt[r])];if(drand48()*600<TPOP[q]){pick=q;break;}}}Q[nq++]=pick;}
 int byst=getenv("STATIONS")!=0;if(byst){size_t q;Q=rd(".",getenv("STATIONS"),&q,4);nq=q;}
 for(int w=0;w<procs;w++)if(!fork()){double T=now();
  next_choice=malloc(4*W);next_in_trip=malloc(4*W);uint8_t*use=calloc(W,1);uint8_t*In=malloc(W),*Out=malloc(W),*Us=malloc(W);int16_t*hr=malloc(2*W);
  for(int d=0;d<3;d++){last_of_trip[d]=malloc(4*day_copies[d].trip_count);for(int q=day_copies[d].first;q<day_copies[d].end;q++){const uint32_t*h=day_copies[d].hops+3*(size_t)q;int a=part[h[0]&TWENTY_BITS],b=part[h[1]&TWENTY_BITS];hr[copy_base[d]+q]=a==b?a:-1;}}
  for(int j=w;j<(getenv("DBG")?4:nq*2);j+=procs){int tile=Q[j/2],dir=(j/2+j)&1;int32_t as[4096],aw[4096];int ac=0;if(byst){as[0]=tile;aw[0]=0;ac=1;}else for(uint32_t e=TO[tile];e<TO[tile+1];e++){as[ac]=TS[e];aw[ac++]=TW[e];}
   for(int d=0;d<3;d++)memset(last_of_trip[d],-1,4*day_copies[d].trip_count);
   if(scan(dir,ac,as,aw,1)<0){fprintf(stderr,"scan\n");_exit(1);}
   // In: some user of this ride has been outside its region before. Out: the rest of the way leaves the region.
   memset(In,0,W);memset(Us,0,W);
   for(int s=0;s<NS;s++){StationState*st=&station_states[s];Pair*P=pairs_of(st);for(uint32_t i=0;i<st->count;i++){int32_t lv,ar;if(dir==0){lv=P[i].leave+taken_off(P[i].arrive);ar=arrival_of(P[i].arrive);}else{lv=-arrival_of(P[i].arrive);ar=-P[i].leave-taken_off(P[i].arrive);}
     if(lv<0||(dir==0&&lv>=86400+3600)||(dir==1&&lv>=86400)||ar-lv>86400)continue;Us[P[i].hop]=1;if(hr[P[i].hop]!=part[s])In[P[i].hop]=1;}}
   int stp=dir==0?-1:1;
   for(int pass=0;pass<2;pass++){ // pass 0: scan order (Out), pass 1: the other way (In, marks)
   int32_t cur[3],st[3];int sp=pass?stp:-stp;for(int d=0;d<3;d++){int first=sp<0;cur[d]=first?day_copies[d].end-1:day_copies[d].first;st[d]=first?day_copies[d].first-1:day_copies[d].end;}
   int asc=sp<0;
   for(;;){int b=-1;int32_t bt=0;for(int d=0;d<3;d++)if(cur[d]!=st[d]){int32_t t=(hop_departure_second(day_copies[d].hops,cur[d])+day_copies[d].shift)*(asc?1:-1);if(b<0||t<bt||(t==bt&&asc&&d<b)||(t==bt&&!asc&&d>b)){b=d;bt=t;}}
     if(b<0)break;int32_t me=copy_base[b]+cur[b];cur[b]+=sp;int32_t nxh=next_choice[me];if(nxh==-1)nxh=next_in_trip[me];
     if(pass==0){Out[me]=nxh>=0&&(hr[nxh]!=hr[me]||Out[nxh]);continue;}
     if(!Us[me])continue;if(hr[me]>=0&&In[me]&&Out[me]&&use[me]<255)use[me]++;
     if(nxh>=0){Us[nxh]=1;if(In[me]||hr[nxh]!=hr[me])In[nxh]=1;if(hr[me]==-1)In[nxh]=1;}}}
   if(w==0&&(j/procs)%8==0)fprintf(stderr,"%d of %d %.0fs mem %.0fMB\n",j,nq*2,now()-T,memory_bytes()/1e6);
  }
  snprintf(p,600,"%s.%d",v[8],w);FILE*f=fopen(p,"wb");fwrite(use,1,W,f);fclose(f);_exit(0);}
 while(wait(0)>0);
 uint8_t*tot=calloc(W,1);for(int w=0;w<procs;w++){snprintf(p,600,"%s.%d",v[8],w);FILE*f=fopen(p,"rb");uint8_t*u=malloc(W);fread(u,1,W,f);fclose(f);unlink(p);for(size_t i=0;i<W;i++){int z=tot[i]+u[i];tot[i]=z>255?255:z;}free(u);}
 FILE*f=fopen(v[8],"wb");fwrite(tot,1,W,f);fclose(f);
 size_t h[8]={0},cross=0,loc=0;for(int d=0;d<3;d++)for(int q=day_copies[d].first;q<day_copies[d].end;q++){const uint32_t*hh=day_copies[d].hops+3*(size_t)q;int a=part[hh[0]&TWENTY_BITS],b=part[hh[1]&TWENTY_BITS];int u=tot[copy_base[d]+q];if(a!=b)cross++;else{loc++;for(int z=0;z<8;z++)if(u>=(1<<z))h[z]++;}}
 printf("k %d samples %d crossing %zu local %zu used>=1,2,4..:",k,nq*2,cross,loc);for(int z=0;z<8;z++)printf(" %.2f%%",100.*h[z]/loc);puts("");}
