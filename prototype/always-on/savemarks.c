#include "common.h"
// savemarks <base> <y> <t> <m> x <thr is argv 9> ... : writes marks-<kind> per hop
int main(int c,char**v){const char*base=v[1];int thr=1;Day days[3];int which[3],nd=0;const char*nm[3];char p[600];for(int i=0;i<3;i++){int j;for(j=0;j<i;j++)if(!strcmp(v[2+i],v[2+j]))break;if(j<i){which[i]=which[j];continue;}snprintf(p,600,"%s/%s",base,v[2+i]);days[nd]=load_day(p);nm[nd]=v[2+i];which[i]=nd++;}
#include "marks.inc"
 for(int d=0;d<nd;d++){snprintf(p,600,"%s/marks-%s%s",base,nm[d],getenv("SUFFIX")?getenv("SUFFIX"):"");FILE*f=fopen(p,"wb");fwrite(mk[d],1,days[d].hops,f);fclose(f);size_t k=0;for(size_t h=0;h<days[d].hops;h++)k+=mk[d][h];printf("%s %zu of %zu\n",p,k,days[d].hops);}return 0;}
