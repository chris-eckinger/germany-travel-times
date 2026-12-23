// Adds the results of engine/build/list_results up to the lists: standard input: per place 24 16-bit minutes per tile.
// Usage: sums TILES_AND_STATIONS PLACES lists.txt OUTPUT_PREFIX   writes OUTPUT_PREFIX.<list key>.x32 (means in 1/32 minutes)
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
int main(int c,char**a){long N=atol(a[1])*24;int P=atoi(a[2]);FILE*f=fopen(a[3],"r");static int w[8][64];static char key[8][32];int L=0;while(fscanf(f,"%31s",key[L])==1){for(int p=0;p<P;p++)fscanf(f,"%d",&w[L][p]);L++;}
 uint16_t*m=malloc(N*2);uint32_t*s[8];int ws[8]={0};for(int l=0;l<L;l++)s[l]=calloc(N,4);
 for(int p=0;p<P;p++){if(fread(m,2,N,stdin)!=(size_t)N){fprintf(stderr,"short\n");return 1;}for(int l=0;l<L;l++)if(w[l][p]){int k=w[l][p];ws[l]+=k;for(long i=0;i<N;i++)s[l][i]+=k*m[i];}}
 for(int l=0;l<L;l++){for(long i=0;i<N;i++)m[i]=(uint16_t)((s[l][i]*32.0)/ws[l]+0.5);char n[512];snprintf(n,512,"%s.%s.x32",a[4],key[l]);FILE*o=fopen(n,"wb");fwrite(m,2,N,o);fclose(o);}return 0;}
