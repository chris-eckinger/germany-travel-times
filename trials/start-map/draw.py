"""draw.py SCRATCH OUT [borders as list of minutes]: the picture of the averages with the page's colours, or with its colours laid over other borders."""
import numpy as np,json,sys
from PIL import Image,ImageDraw,ImageFont
S=sys.argv[1]+'/';D=S+'sc/europe/';a=np.load(S+'ea/large.npy');la=np.fromfile(D+'tile_latitudeE7.Int32Array','i4')[a]/1e7;lo=np.fromfile(D+'tile_longitudeE7.Int32Array','i4')[a]/1e7;m=np.load(S+'rk/mean.npy');cap=np.load(S+'rk/cap.npy')
C=json.load(open(S+'rk/colours.json'));rgb=lambda c:tuple(int(c[i:i+2],16) for i in (1,3,5)) if c[0]=='#' else tuple(map(int,c[4:-1].split(',')));cols=[rgb(c) for c in C['colours']];e=C['ends']
if len(sys.argv)>3:
    e=json.loads(sys.argv[3]);K=len(e)+1;src=cols[:-1]
    if len(sys.argv)>4:                                    # only the purple of "over 6 hours", from its palest to its darkest
        q=np.array([(238,226,252)]+src[-4:-1]+[src[-1]],float);z=np.linspace(0,len(q)-1,K);cols=[tuple(int(np.interp(v,range(len(q)),q[:,j])) for j in range(3)) for v in z]+[cols[-1]]
    else:cols=[src[round(i*(len(src)-1)/(K-1))] for i in range(K)]+[cols[-1]]
W=1500;w,E=-11,30.5;y=lambda t:np.log(np.tan(np.pi/4+np.radians(t)/2));s=W/np.radians(E-w);top=y(71.3);H=int((top-y(34.4))*s);X=((np.radians(lo-w))*s).astype(int);Y=((top-y(la))*s).astype(int)
im=np.full((H,W,3),244,'u1');k=np.searchsorted(e,m,'right');pal=np.array(cols,'u1');ok=(X>=0)&(X<W-1)&(Y>=0)&(Y<H-1);o=np.argsort(-m);o=o[ok[o]]
for dx in (0,1):
    for dy in (0,1):im[Y[o]+dy,X[o]+dx]=np.where((cap[o]>.995)[:,None],np.array(cols[-1]),pal[k[o]])
im=Image.fromarray(im);d=ImageDraw.Draw(im);f=ImageFont.load_default(20);u=[i for i in range(len(e)+1) if (k[ok]==i).mean()>.0005]
h=lambda v:f'{v/60:g} h';
for r,i in enumerate(u):d.rectangle([20,20+r*30,50,44+r*30],fill=cols[i]);d.text((60,20+r*30),('under '+h(e[i])) if i<len(e) else 'more',fill=(0,0,0),font=f)
d.rectangle([20,20+len(u)*30,50,44+len(u)*30],fill=cols[-1]);d.text((60,20+len(u)*30),'no connection',fill=(0,0,0),font=f);im.save(sys.argv[2])
