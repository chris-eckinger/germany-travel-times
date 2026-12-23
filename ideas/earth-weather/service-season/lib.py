import numpy as np
import os; D=os.environ['INPUTS']+'/'   # folder with the four days, stations.bin and tiles.bin
def streams(f):
    b=np.memmap(D+f,np.uint8,'r');n=int(b[12:16].view('<u4')[0]);o={}
    for e in range(n):
        h=bytes(b[64+40*e:64+40*e+40]);name=h[:24].split(b'\0')[0].decode();o[name]=(h[24:28],int.from_bytes(h[28:32],'little'),int.from_bytes(h[32:36],'little'),h[36:40])
    return b,o
def get(f,name,t):
    b,o=streams(f);_,n,at,_=o[name];return np.frombuffer(b,t,n,at)
