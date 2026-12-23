// slow <parent pid> <percent on>: lets the renderer processes below this process run only part of the time (own test browser only)
#include <stdio.h>
#include <stdlib.h>
#include <signal.h>
#include <string.h>
#include <unistd.h>
int main(int c,char**v){int root=atoi(v[1]),on=atoi(v[2]),pid[64],n=0,round=0;while(kill(root,0)==0){if(round++%25==0){n=0;FILE*f=popen("ps -eo pid,args --no-headers|grep -- --type=renderer|grep -v grep","r");char l[4096];while(n<64&&fgets(l,4096,f))pid[n++]=atoi(l);pclose(f);}for(int i=0;i<n;i++)kill(pid[i],SIGCONT);usleep(on*200);for(int i=0;i<n;i++)kill(pid[i],SIGSTOP);usleep((100-on)*200);}for(int i=0;i<n;i++)kill(pid[i],SIGCONT);return 0;}
