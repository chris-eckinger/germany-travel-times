// build <base> <partfile> <outdir> <order 0/1> <marks dir pattern: file with one uint8 per hop, per day, or "-">
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cstdint>
#include <vector>
#include <string>
#include <algorithm>
#include <unordered_map>
#include <map>
#include <numeric>
#include <zlib.h>
extern "C"{
#include "common.h"
}
using namespace std; typedef int32_t i32; typedef uint64_t u64;
static const char*KIND[4]={"weekday","friday","saturday","sunday"};
struct Seg{vector<i32> node;vector<uint8_t> fl;vector<i32> ride,dwell;i32 start;uint8_t mode,mask;}; // one trip piece in one file (node numbers local; >=n: pair)
struct Raw{ // compact store of the trip pieces of one file
 vector<i32> off{0},node,ride,dwell,start;vector<uint8_t> fl,mode,mask;
 void add(const Seg&s){node.insert(node.end(),s.node.begin(),s.node.end());ride.insert(ride.end(),s.ride.begin(),s.ride.end());dwell.insert(dwell.end(),s.dwell.begin(),s.dwell.end());fl.insert(fl.end(),s.fl.begin(),s.fl.end());start.push_back(s.start);mode.push_back(s.mode);mask.push_back(s.mask);off.push_back(ride.size());}
 size_t trips()const{return start.size();} // node index of trip t = off[t]+t
};
static u64 mix(u64 h,u64 v){h=(h^v)*0x9E3779B97F4A7C15ull;return h^(h>>29);}
typedef vector<uint8_t> Bytes;
static void vu(Bytes&b,uint32_t v){while(v>127){b.push_back(v|128);v>>=7;}b.push_back(v);}
static void vz(Bytes&b,i32 v){vu(b,((uint32_t)v<<1)^(uint32_t)(v>>31));}
enum{S_CHANGE,S_FOOT_N,S_FOOT_TO,S_FOOT_SEC,S_PAIRS,S_EDGE_N,S_EDGE_TO,S_EDGE_RIDE,S_LEN,S_FIRST,S_MODE,S_NPROF,S_NTRIPS,S_RANK,S_FLAGS,S_RIDE,S_DWELL,S_START,S_PROF,S_MASK,S_GLOBAL,S_COUNT};
static const char*SN[]={"change","foot_n","foot_to","foot_sec","pairs","edge_n","edge_to","edge_ride","len","first","mode","nprof","ntrips","rank","flags","ride","dwell","start","prof","mask","global"};
static size_t defl(const Bytes&in,Bytes&out,int lv=9){z_stream z{};deflateInit2(&z,lv,Z_DEFLATED,15,9,Z_DEFAULT_STRATEGY);out.resize(deflateBound(&z,in.size()));z.next_in=(Bytef*)in.data();z.avail_in=in.size();z.next_out=out.data();z.avail_out=out.size();deflate(&z,Z_FINISH);out.resize(z.total_out);deflateEnd(&z);return out.size();}
int main(int c,char**v){setvbuf(stdout,0,_IOLBF,0);string base=v[1];size_t n;i32*part=(i32*)rd(v[1],v[2],&n,4);string outd=v[3];int order=atoi(v[4]);double T0=now();
 int K=0;for(size_t i=0;i<n;i++)K=max(K,part[i]+1);
 i32*FO=(i32*)rd(v[1],"fp_offsets.i4",0,4),*FT=(i32*)rd(v[1],"fp_targets.i4",0,4),*FS=(i32*)rd(v[1],"fp_seconds.i4",0,4);uint8_t*CR=(uint8_t*)rd(v[1],"change_row.u1",0,1);double*LA=(double*)rd(v[1],"lat.f8",0,8),*LO=(double*)rd(v[1],"lon.f8",0,8);
 for(size_t s=0;s<n;s++)for(i32 e=FO[s];e<FO[s+1];e++)if(part[FT[e]]!=part[s]){fprintf(stderr,"a walk crosses a cut: stations %d and %d\n",(int)s,(int)FT[e]);exit(4);}
 {vector<i32> z(K);for(size_t s=0;s<n;s++)if(++z[part[s]]>1000000||K>255){fprintf(stderr,"too many stations in region %d, or too many regions\n",(int)part[s]);exit(5);}}
 // station numbers inside the regions
 vector<i32> loc(n),glob(n),roff(K+1);{vector<i32> o(n);iota(o.begin(),o.end(),0);vector<uint32_t> key(n);if(order)for(size_t s=0;s<n;s++){uint32_t x=(LO[s]/1e7+30)*1000,y=LA[s]/1e7*1700,d=0;for(uint32_t q=1u<<16;q;q>>=1){uint32_t rx=(x&q)>0,ry=(y&q)>0;d=d*4+((3*rx)^ry);if(!ry){if(rx){x=~x&0x1ffff;y=~y&0x1ffff;}swap(x,y);}}key[s]=d;}
  stable_sort(o.begin(),o.end(),[&](i32 a,i32 b){return part[a]!=part[b]?part[a]<part[b]:key[a]<key[b];});for(size_t i=0;i<n;i++){glob[o[i]]=i;roff[part[o[i]]+1]=i+1;}for(size_t i=0;i<n;i++)loc[i]=glob[i]-roff[part[i]];}
 // days -> trips with a mask of days
 int nd=0;Day D[4];uint8_t*TF[4],*MK[4],*MT[4];for(int d=0;d<4;d++){string p=base+"/"+KIND[d];FILE*f=fopen((p+"/trip_mode.Uint8Array").c_str(),"rb");if(!f)break;fclose(f);D[d]=load_day(p.c_str());string t=base+"/"+KIND[d]+"-ticket";f=fopen((t+"/hop_flags.Uint8Array").c_str(),"rb");if(f){fclose(f);size_t q;TF[d]=(uint8_t*)rd(t.c_str(),"hop_flags.Uint8Array",&q,1);if(q!=D[d].hops)exit(2);}else TF[d]=0;
  for(int m=0;m<2;m++){string g=base+"/marks-"+KIND[d]+(m?"-ticket":"");f=fopen(g.c_str(),"rb");uint8_t*x=0;if(f){fclose(f);size_t q;x=(uint8_t*)rd(".",g.c_str(),&q,1);if(q!=D[d].hops)exit(3);}(m?MT:MK)[d]=x;}nd++;}
 struct Id{i32 day;i32 trip;uint8_t mask;};vector<Id> ids;vector<size_t> fh[4];size_t hops_in=0;
 // true rides and dwells are read through these
 auto ride=[&](int d,size_t h){int r=D[d].ride[h];if(r==65535){i32*q=lower_bound(D[d].lrh,D[d].lrh+D[d].nlr,(i32)h);r=D[d].lrs[q-D[d].lrh];}return r;};
 auto dwell=[&](int d,size_t h){int r=D[d].dwell[h];if(r==65535){i32*q=lower_bound(D[d].ldh,D[d].ldh+D[d].nld,(i32)h);r=D[d].lds[q-D[d].ldh];}return r;};
 vector<uint8_t> MA,MB; // marks per id hop (union of the days)
 vector<size_t> ih{0};
 {unordered_multimap<u64,i32> H;H.reserve(6000000);for(int d=0;d<nd;d++){Day&x=D[d];fh[d].resize(x.trips+1);for(size_t t=0;t<x.trips;t++)fh[d][t+1]=fh[d][t]+x.th[t];
  vector<uint8_t> mis(x.trips,0);{size_t t=0;for(size_t i=0;i<x.nmis;i++){t=upper_bound(fh[d].begin(),fh[d].end(),(size_t)x.mh[i])-fh[d].begin()-1;mis[t]=1;}}
  for(size_t t=0;t<x.trips;t++){size_t a=fh[d][t],b=fh[d][t+1];bool live=false;for(size_t h=a;h<b;h++)if(x.flags[h]||(TF[d]&&TF[d][h])){live=true;break;}if(!live)continue;hops_in+=b-a;
   u64 k=mix(mix(x.first[t],x.start[t]),x.mode[t]*64+mis[t]);for(size_t h=a;h<b;h++)k=mix(k,(u64)x.arr[h]<<20^(u64)x.ride[h]<<4^x.flags[h]^(u64)(TF[d]?TF[d][h]:0)<<2^(h>a?(u64)x.dwell[h]<<44:0));
   i32 at=-1;if(!mis[t]){auto r=H.equal_range(k);for(auto i=r.first;i!=r.second;++i)if(!(ids[i->second].mask>>d&1)){Id&o=ids[i->second];Day&y=D[o.day];size_t oa=fh[o.day][o.trip];if(y.th[o.trip]==x.th[t]&&y.first[o.trip]==x.first[t]&&y.start[o.trip]==x.start[t]&&!memcmp(y.arr+oa,x.arr+a,4*(b-a))&&!memcmp(y.ride+oa,x.ride+a,2*(b-a))){at=i->second;break;}}}
   if(at<0){at=ids.size();ids.push_back({d,(i32)t,(uint8_t)(1<<d)});H.emplace(k,at);ih.push_back(ih.back()+(b-a));MA.resize(ih.back());MB.resize(ih.back());}else ids[at].mask|=1<<d;
   for(size_t h=a;h<b;h++){if(MK[d])MA[ih[at]+h-a]|=MK[d][h]!=0;if(MT[d])MB[ih[at]+h-a]|=MT[d][h]!=0;}}}}
 printf("%d kinds of day, rides %.1f M, trips kept once %zu with %.1f M rides, %.1fs\n",nd,hops_in/1e6,ids.size(),ih.back()/1e6,now()-T0);
 // split
 vector<Raw> R(K+2);map<pair<i32,i32>,i32> pairno;vector<array<i32,3>> pairs;unordered_map<u64,vector<uint8_t>> used;
 vector<unordered_map<i32,i32>> lp(K+2);vector<vector<i32>> lpl(K+2); // global pair -> local pair
 vector<i32> ov[2];ov[0].assign(n,-1);ov[1].assign(n,-1);vector<i32> ovl[2];
 // overlay stations: found first, numbered in the order of the stations
 for(int pass=0;pass<2;pass++){if(pass)for(int m=0;m<2;m++){vector<pair<i32,i32>> o;for(size_t s=0;s<n;s++)if(ov[m][s]==0)o.push_back({glob[s],(i32)s});sort(o.begin(),o.end());for(auto&q:o){ov[m][q.second]=ovl[m].size();ovl[m].push_back(q.second);}}
 vector<i32> na,nz,nr,nw;vector<uint8_t> nf,nm;Seg reg,over[2];int openr;bool openo[2];
 #define MARK(m,s) do{ov[m][s]=0;}while(0)
 for(size_t i=0;i<ids.size();i++){Id&o=ids[i];int d=o.day;Day&x=D[d];size_t a=fh[d][o.trip],b=fh[d][o.trip+1];int s=x.first[o.trip];na.clear();nz.clear();nr.clear();nw.clear();nf.clear();nm.clear();
  size_t mi=lower_bound(x.mh,x.mh+x.nmis,(i32)a)-x.mh;
  for(size_t h=a;h<b;h++){int dw=h>a?dwell(d,h):0;uint8_t f=x.flags[h]|(TF[d]?TF[d][h]<<2:0),m=MA[ih[i]+h-a]|MB[ih[i]+h-a]<<1;
   if(mi<x.nmis&&x.mh[mi]==(i32)h){int t=x.ms[mi++];if(h>a){na.push_back(s);nz.push_back(t);nr.push_back(dw);nw.push_back(0);nf.push_back(0);nm.push_back(m&nm.back());dw=0;}s=t;}
   na.push_back(s);nz.push_back(x.arr[h]);nr.push_back(ride(d,h));nw.push_back(dw);nf.push_back(f);nm.push_back(m);s=x.arr[h];}
  int liveb=0;for(uint8_t f:nf)liveb|=((f&3)?1:0)|((f&12)?4:0);int clock=x.start[o.trip];openr=-1;openo[0]=openo[1]=false;int L=na.size();
  auto flush=[&](Seg&g,int r){if(g.ride.empty())return;bool live=false;for(uint8_t f:g.fl)live|=f!=0;if(live)R[r].add(g);g.ride.clear();g.dwell.clear();g.fl.clear();g.node.clear();};
  if(!pass){for(int q=0;q<L;q++)for(int m=0;m<2;m++)if((nm[q]>>m&1)||part[na[q]]!=part[nz[q]]){MARK(m,na[q]);MARK(m,nz[q]);}continue;}
  // the last alighting ahead decides nothing here: all rides are kept
  int gapr[2]={0,0},gapn[2]={0,0};
  auto put=[&](Seg&g,bool isnew,int r,int from,int to,int rd_,int dw_,int f){if(isnew){flush(g,r);g.node.push_back(from);g.start=clock;g.mode=x.mode[o.trip];g.mask=o.mask;dw_=0;}g.node.push_back(to);g.ride.push_back(rd_);g.dwell.push_back(dw_);g.fl.push_back(f);};
  int q=0;auto bridge=[&](int m,int A){if(openo[m]&&gapn[m]){put(over[m],false,K+m,0,ov[m][A],gapr[m]+nw[q],0,0);gapr[m]=0;}};
  for(;q<L;q++){clock+=nw[q];int A=na[q],Z=nz[q],ra=part[A],rz=part[Z],f=nf[q];int prevr=openr;
   if(ra==rz){if(openr!=ra){if(openr>=0)flush(reg,openr);}put(reg,openr!=ra,ra,loc[A],loc[Z],nr[q],nw[q],f);openr=ra;
    for(int m=0;m<2;m++){if(nm[q]>>m&1){bridge(m,A);put(over[m],!openo[m],K+m,ov[m][A],ov[m][Z],nr[q],gapn[m]?0:nw[q],m?f>>2:f&3);gapn[m]=0;openo[m]=true;}else if(openo[m]){gapr[m]+=nw[q]+nr[q];gapn[m]=1;}}}
   else{u64 key=((u64)A*n+Z)*400000+clock;auto&us=used[key];int k=0;while(k<(int)us.size()&&(us[k]&o.mask))k++;if(k==(int)us.size())us.push_back(0);us[k]|=o.mask;
    array<i32,3> pk{glob[A],glob[Z],k};static map<array<i32,3>,i32> pn;auto it=pn.find(pk);i32 G;if(it==pn.end()){G=pairs.size();pn[pk]=G;pairs.push_back(pk);}else G=it->second;
    auto P=[&](int r){auto j=lp[r].find(G);if(j!=lp[r].end())return j->second;i32 z=lpl[r].size();lp[r][G]=z;lpl[r].push_back(G);return z;};
    const int PB=1<<28;int fa=(f&5)|liveb<<1,fz=(f&10)|liveb;
    if(openr!=ra&&openr>=0)flush(reg,openr);put(reg,openr!=ra,ra,loc[A],PB+P(ra),0,nw[q],fa);flush(reg,ra);put(reg,true,rz,PB+P(rz),loc[Z],nr[q],0,fz);openr=rz;
    for(int m=0;m<2;m++){int f1=m?fa>>2:fa&3,f2=m?fz>>2:fz&3;bridge(m,A);put(over[m],!openo[m],K+m,ov[m][A],PB+P(K+m),0,gapn[m]?0:nw[q],f1);gapn[m]=0;put(over[m],false,K+m,0,ov[m][Z],nr[q],0,f2);openo[m]=true;}}
   clock+=nr[q];}
  if(openr>=0)flush(reg,openr);for(int m=0;m<2;m++)flush(over[m],K+m);}
 }
 for(int d=0;d<nd;d++){Day&x=D[d];free(x.arr);free(x.ride);free(x.dwell);free(x.flags);}
 printf("split into %d regions, pairs %zu, overlay stations %zu / %zu, %.1fs\n",K,pairs.size(),ovl[0].size(),ovl[1].size(),now()-T0);
 {FILE*f=fopen((outd+"/numbers.i4").c_str(),"wb");fwrite(glob.data(),4,n,f);fclose(f);f=fopen((outd+"/offsets.i4").c_str(),"wb");fwrite(roff.data(),4,K+1,f);fclose(f);f=fopen((outd+"/part.i4").c_str(),"wb");fwrite(part,4,n,f);fclose(f);}
 {FILE*f=fopen((outd+"/pairs.i4").c_str(),"wb");for(auto&p:pairs)fwrite(p.data(),4,3,f);fclose(f);}
 vector<i32> inv(n);for(size_t s=0;s<n;s++)inv[glob[s]]=s;
 size_t tot=0,totraw=0;vector<size_t> sec(S_COUNT),secr(S_COUNT);
 #pragma omp parallel for schedule(dynamic,1)
 for(int r=0;r<K+2;r++){Raw&w=R[r];int ns=r<K?roff[r+1]-roff[r]:ovl[r-K].size(),np=lpl[r].size();vector<Bytes> S(S_COUNT);const int PB=1<<28;
  for(i32&q:w.node)if(q>=PB)q=q-PB+ns;
  auto old=[&](int s){return r<K?inv[roff[r]+s]:ovl[r-K][s];};
  size_t fn=0;                                                      // walks as the engine lists them: both ways, the shorter one where the data has two
  for(int s=0;s<ns;s++){int o=old(s);S[S_CHANGE].push_back(CR[o]);vector<pair<i32,i32>> t;for(i32 e=FO[o];e<FO[o+1];e++){int u=r<K?loc[FT[e]]:ov[r-K][FT[e]];if(u>=0)t.push_back({u,FS[e]});}
   // Each walk once, at the station with the lower number: 2 x seconds when it is as long the other way round, else 1, then there and back (seconds + 1, 0: none).
   auto to=[&](int from,int target){int v=-1;for(i32 e=FO[from];e<FO[from+1];e++)if(FT[e]==target)v=v<0?FS[e]:min(v,(int)FS[e]);return v;};
   vector<pair<i32,i32>> up;for(auto&q:t)if(q.first>s)up.push_back({q.first,0});sort(up.begin(),up.end());up.erase(unique(up.begin(),up.end()),up.end());
   for(auto&q:t)if(q.first<s&&to(old(q.first),o)<0){fprintf(stderr,"a walk exists in one direction only, from %d to %d\n",o,old(q.first));exit(6);}
   vu(S[S_FOOT_N],up.size());int l=s;for(auto&q:up){int f=to(o,old(q.first)),g=to(old(q.first),o);vu(S[S_FOOT_TO],q.first-l-1);l=q.first;fn+=(f>=0)+(g>=0);if(f==g)vu(S[S_FOOT_SEC],2*f);else{vu(S[S_FOOT_SEC],1);vu(S[S_FOOT_SEC],f+1);vu(S[S_FOOT_SEC],g+1);}}}
  if(r>=K){int l=0;for(i32 s:ovl[r-K]){vu(S[S_GLOBAL],glob[s]-l);l=glob[s];}}
  for(i32 g:lpl[r]){S[S_PAIRS].insert(S[S_PAIRS].end(),(uint8_t*)&g,(uint8_t*)&g+4);}
  size_t T=w.trips();vector<i32> o(T);iota(o.begin(),o.end(),0);auto ND=[&](i32 t){return w.node.data()+w.off[t]+t;};auto LN=[&](i32 t){return w.off[t+1]-w.off[t];};
  auto pat=[&](i32 a,i32 b){if(w.mode[a]!=w.mode[b])return w.mode[a]<w.mode[b]?-1:1;int la=LN(a),lb=LN(b),m=min(la,lb)+1;const i32*x=ND(a),*y=ND(b);for(int i=0;i<m;i++)if(x[i]!=y[i])return x[i]<y[i]?-1:1;if(la!=lb)return la<lb?-1:1;return memcmp(&w.fl[w.off[a]],&w.fl[w.off[b]],la);};
  auto prof=[&](i32 a,i32 b){int l=LN(a);int q=memcmp(&w.ride[w.off[a]],&w.ride[w.off[b]],4*l);return q?q:memcmp(&w.dwell[w.off[a]],&w.dwell[w.off[b]],4*l);};
  sort(o.begin(),o.end(),[&](i32 a,i32 b){int q=pat(a,b);if(q)return q<0;if(w.start[a]!=w.start[b])return w.start[a]<w.start[b];q=prof(a,b);if(q)return q<0;return w.mask[a]<w.mask[b];});
  // edges
  vector<pair<u64,i32>> E;vector<size_t> pb;for(size_t i=0;i<T;i++)if(!i||pat(o[i-1],o[i])){pb.push_back(i);const i32*x=ND(o[i]);for(int j=0;j<LN(o[i]);j++)E.push_back({(u64)x[j]<<32|(uint32_t)x[j+1],0});}pb.push_back(T);
  sort(E.begin(),E.end());vector<array<i32,4>> U;for(size_t i=0;i<E.size();){size_t j=i;while(j<E.size()&&E[j].first==E[i].first)j++;U.push_back({(i32)(E[i].first>>32),(i32)E[i].first,(i32)(j-i),0});i=j;}
  auto ek=[&](i32 a,i32 b){size_t lo=0,hi=U.size();while(lo<hi){size_t m=(lo+hi)/2;if(U[m][0]<a||(U[m][0]==a&&U[m][1]<b))lo=m+1;else hi=m;}return lo;};
  // typical ride: the most frequent one over the profiles
  {vector<vector<pair<i32,i32>>> tr(U.size());for(size_t p=0;p+1<pb.size();p++){for(size_t i=pb[p];i<pb[p+1];i++){if(i>pb[p]&&!prof(o[i-1],o[i]))continue;const i32*x=ND(o[i]);for(int j=0;j<LN(o[i]);j++){auto&q=tr[ek(x[j],x[j+1])];int rr=w.ride[w.off[o[i]]+j];bool ok=false;for(auto&z:q)if(z.first==rr){z.second++;ok=true;break;}if(!ok)q.push_back({rr,1});}}}
   for(size_t i=0;i<U.size();i++){int bc=0;for(auto&z:tr[i])if(z.second>bc){bc=z.second;U[i][3]=z.first;}}}
  vector<i32> byr(U.size()),rank(U.size());iota(byr.begin(),byr.end(),0);sort(byr.begin(),byr.end(),[&](i32 a,i32 b){return U[a][0]!=U[b][0]?U[a][0]<U[b][0]:U[a][2]!=U[b][2]?U[a][2]>U[b][2]:a<b;});
  {size_t i=0;for(int s=0;s<ns+np;s++){size_t j=i;int l=s;while(j<byr.size()&&U[byr[j]][0]==s){auto&u=U[byr[j]];rank[byr[j]]=j-i;vz(S[S_EDGE_TO],u[1]-l);l=u[1];vu(S[S_EDGE_RIDE],u[3]%60==0?u[3]/60*2:u[3]*2+1);j++;}vu(S[S_EDGE_N],j-i);i=j;}}
  int lf=0;i32 scratch=0,maxlen=0;i32 cnt_t[4]={0},cnt_h[4]={0},cnt_c[4]={0};size_t nprofs=0;
  for(size_t p=0;p+1<pb.size();p++){i32 t0=o[pb[p]];int l=LN(t0);const i32*x=ND(t0);maxlen=max(maxlen,l);int nc=0;for(int j=0;j<=l;j++)nc+=x[j]>=ns;
   bool min_=true;for(size_t i=pb[p];i<pb[p+1]&&min_;i++){i32 t=o[i];if(w.start[t]%60)min_=false;for(int j=0;j<l&&min_;j++)if(w.ride[w.off[t]+j]%60||w.dwell[w.off[t]+j]%60)min_=false;}int un=min_?60:1;
   vu(S[S_LEN],l);vz(S[S_FIRST],x[0]-lf);lf=x[0];S[S_MODE].push_back(w.mode[t0]|(min_?4:0));vu(S[S_NTRIPS],pb[p+1]-pb[p]);
   vector<i32> ty(l);for(int j=0;j<l;j++){size_t e=ek(x[j],x[j+1]);vu(S[S_RANK],rank[e]);ty[j]=U[e][3]/un;S[S_FLAGS].push_back(w.fl[w.off[t0]+j]);}
   vector<i32> pr;int ls=0;for(size_t i=pb[p];i<pb[p+1];i++){i32 t=o[i];int q=pr.size()-1;while(q>=0&&prof(pr[q],t))q--;if(q<0){const i32*rr=&w.ride[w.off[t]],*dd=&w.dwell[w.off[t]];for(int j=0;j<l;j++){vz(S[S_RIDE],rr[j]/un-(pr.empty()?ty[j]:w.ride[w.off[pr.back()]+j]/un));if(j)vz(S[S_DWELL],dd[j]/un-(pr.empty()?0:w.dwell[w.off[pr.back()]+j]/un));}pr.push_back(t);vu(S[S_PROF],0);nprofs++;}else vu(S[S_PROF],pr.size()-q);
     vu(S[S_START],w.start[t]/un-ls);ls=w.start[t]/un;S[S_MASK].push_back(w.mask[t]);for(int d=0;d<4;d++)if(w.mask[t]>>d&1){cnt_t[d]++;cnt_h[d]+=l;cnt_c[d]+=nc;}}
   vu(S[S_NPROF],pr.size());scratch=max<i32>(scratch,pr.size()*l);}
  Bytes f;vector<i32> head{0x33545447,ns,np,(i32)pb.size()-1,maxlen,scratch,r<K?roff[r]:-1,(i32)(S[S_FOOT_TO].size()?0:0)};head[7]=fn;head.push_back(U.size());for(int d=0;d<4;d++)head.push_back(cnt_t[d]);for(int d=0;d<4;d++)head.push_back(cnt_h[d]);for(int d=0;d<4;d++)head.push_back(cnt_c[d]);
  size_t at=4*(head.size()+S_COUNT);for(int s=0;s<S_COUNT;s++){at=(at+3)&~(size_t)3;head.push_back(at);at+=S[s].size();}
  f.assign((uint8_t*)head.data(),(uint8_t*)head.data()+4*head.size());for(int s=0;s<S_COUNT;s++){while(f.size()&3)f.push_back(0);f.insert(f.end(),S[s].begin(),S[s].end());}
  Bytes z;defl(f,z);char nm[300];snprintf(nm,300,"%s/%s%02d.raw",outd.c_str(),r<K?"region-":"overlay-",r<K?r:r-K);FILE*g=fopen(nm,"wb");fwrite(f.data(),1,f.size(),g);fclose(g);strcpy(nm+strlen(nm)-3,"bin");g=fopen(nm,"wb");fwrite(z.data(),1,z.size(),g);fclose(g);
  #pragma omp critical
  {printf("%s %2d stations %6d pairs %4d patterns %6zu profiles %7zu trips %7zu rides/day %8d %8d %8d %8d raw %.2f MB file %.3f MB\n",r<K?"region ":"overlay",r<K?r:r-K,ns,np,pb.size()-1,nprofs,T,cnt_h[0],cnt_h[1],cnt_h[2],cnt_h[3],f.size()/1e6,z.size()/1e6);tot+=z.size();totraw+=f.size();for(int s=0;s<S_COUNT;s++){Bytes q;sec[s]+=defl(S[s],q,6);secr[s]+=S[s].size();}}
 }
 printf("ALL files %.2f MB (raw %.2f), %.1fs\n",tot/1e6,totraw/1e6,now()-T0);for(int s=0;s<S_COUNT;s++)printf("  %-9s raw %9zu packed %8zu\n",SN[s],secr[s],sec[s]);
}
