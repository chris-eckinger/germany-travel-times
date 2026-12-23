uint8_t*mk[3];for(int d=0;d<nd;d++)mk[d]=calloc(days[d].hops,1);
if(c>10){ // position in the sorted table -> hop number, as finish_table sorts
 int32_t*ord[3],*dsec[3];size_t hopsn[3];
 for(int d=0;d<nd;d++){Day*x=&days[d];int32_t*cnt=calloc(262145,4);dsec[d]=malloc(4*x->hops);size_t h=0,ld=0,lr=0;for(size_t t=0;t<x->trips;t++){int clock=x->start[t];for(int i=0;i<x->th[t];i++,h++){int ride=x->ride[h],dw=x->dwell[h];if(ride==65535){while(x->lrh[lr]<(int)h)lr++;ride=x->lrs[lr];}if(dw==65535){while(x->ldh[ld]<(int)h)ld++;dw=x->lds[ld];}if(i)clock+=dw;dsec[d][h]=clock;if(clock<262144)cnt[clock]++;clock+=ride;}}
  int kept=0;for(int s=262143;s>=0;s--){kept+=cnt[s];cnt[s]=kept-1;}ord[d]=malloc(4*(size_t)kept);hopsn[d]=kept;for(h=0;h<x->hops;h++)if(dsec[d][h]<262144)ord[d][cnt[dsec[d][h]]--]=h;free(cnt);}
 for(int a=10;a<c;a++){size_t W;uint8_t*u=rd(base,v[a],&W,1);size_t at=0;for(int y=0;y<3;y++){int d=which[y];size_t f=0,e=hopsn[d];if(y==0)while(e>0&&dsec[d][ord[d][e-1]]<86400)e--;else{int lim=y==1?172800:86400;while(f<e&&dsec[d][ord[d][f]]>=lim)f++;}
   for(size_t q=f;q<e;q++,at++)if(u[at]>=thr)mk[d][ord[d][q]]=1;}if(at!=W){printf("window mismatch %zu %zu\n",at,W);exit(1);}free(u);}
 for(int d=0;d<nd;d++){free(ord[d]);free(dsec[d]);}}
if(getenv("GENERAL")){ // a ride used on one run of a line counts for all runs of the same line (same stations)
 int minshare=atoi(getenv("GENERAL"));
 for(int d=0;d<nd;d++){Day*x=&days[d];size_t H=1<<23;int64_t*tab=malloc(8*H);memset(tab,-1,8*H);int32_t*root=malloc(4*x->trips);size_t*fh=malloc(8*(x->trips+1));fh[0]=0;for(size_t t=0;t<x->trips;t++)fh[t+1]=fh[t]+x->th[t];
  int32_t*cnt=calloc(x->hops,4),*runs=calloc(x->trips,4);
  for(size_t t=0;t<x->trips;t++){uint64_t h=x->first[t]*0x9E3779B97F4A7C15ull^x->th[t];for(int i=0;i<x->th[t];i++)h=(h^x->arr[fh[t]+i])*0x100000001B3ull,h^=h>>29;size_t q=h&(H-1);for(;;q=(q+1)&(H-1)){if(tab[q]<0){tab[q]=t;break;}size_t o=tab[q];if(x->th[o]==x->th[t]&&x->first[o]==x->first[t]&&!memcmp(x->arr+fh[o],x->arr+fh[t],4*(size_t)x->th[t]))break;}
   root[t]=tab[q];runs[root[t]]++;for(int i=0;i<x->th[t];i++)cnt[fh[root[t]]+i]+=mk[d][fh[t]+i];}
  for(size_t t=0;t<x->trips;t++)for(int i=0;i<x->th[t];i++){int k_=cnt[fh[root[t]]+i];if(k_>0&&k_*100>=minshare*runs[root[t]])mk[d][fh[t]+i]=1;}
  free(tab);free(root);free(fh);free(cnt);free(runs);}}
