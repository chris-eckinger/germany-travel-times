"""Which stop does one really board at? Reads board.bin (board.c): mean minutes per home, goal and stop, with walking on to another stop (as the page has them) and with boardings at the stop itself only."""
import numpy as np
MX=24; B=np.fromfile('board.bin','<f4').reshape(20,20000,2,MX); off=np.fromfile('homes-off.bin','<i4'); Z=np.fromfile('homes-sec.bin','<i4'); m=np.minimum(np.diff(off),MX)
W=np.full((20000,MX),1e9); 
for a in range(20000): W[a,:m[a]]=Z[off[a]:off[a]+m[a]]
W=W[None]; walk,own=B[:,:,0].astype(float),B[:,:,1].astype(float); page=walk.min(2); ok=(page>=15)&(page<150); print('pairs',ok.sum())
take=lambda A,i:np.take_along_axis(A,i[:,:,None],2)[:,:,0]
bo=own.min(2); near=np.zeros(page.shape,int); d1=(own[:,:,0]-bo)[ok]; d2=(walk[:,:,0]-page)[ok]; q=lambda x:'half %.1f, tenth %.1f, 5+ %.0f%%, 10+ %.0f%%'%(np.median(x),np.percentile(x,90),100*(x>=5).mean(),100*(x>=10).mean())
print('best boarding stop against the page (walking on allowed):',q((bo-page)[ok])); print('nearest, boarding there only:',q(d1)); print('nearest, walking on allowed :',q(d2))
Wb=np.broadcast_to(W,walk.shape)
near1=np.where(walk<=page[:,:,None]+1,Wb,1e12).argmin(2); strict=walk.argmin(2)
shown=ok&(walk[:,:,0]-page>=5)
for name,i in (('nearer one within 1 min',near1),('smallest average',strict)):
    e=take(own,i)-bo
    for w,mm in (('all pairs',ok),('where the line is shown (%.0f%%)'%(100*shown.sum()/ok.sum()),shown)): x=e[mm]; print(name,'|',w,'| boarding at the named stop: within 1 min of the best %.0f%%, within 3 %.0f%%, 10+ worse %.1f%%'%(100*(x<=1).mean(),100*(x<=3).mean(),100*(x>=10).mean()))
t=ok&(own[:,:,0]-bo>=5); print('a line would be useful (boarding at the nearest costs 5+ min) %.0f%%; of these the page rule shows %.0f%%'%(100*t.sum()/ok.sum(),100*(t&shown).sum()/t.sum()))
