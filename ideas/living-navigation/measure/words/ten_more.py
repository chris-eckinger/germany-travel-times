"""Picture: homes within 45 and within 55 minutes of two workplaces. Reads what hours.py reads."""
import sys,io,contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(open('hours.py').read())
from PIL import Image,ImageDraw,ImageFont
at=lambda q,v:min(G,key=lambda g:np.hypot(X[g]-q*70.056,Y[g]-v*111.32)); a,b=at(8.69,50.11),at(8.24,50.07); print('workplaces',[(X[i]/70.056,Y[i]/111.32) for i in (a,b)])
m=np.maximum(TT[a],TT[b]); K=np.cos(np.radians(50.1)); S=1500; W,H=int(.86*K*S),int(.50*S); im=Image.new('RGB',(2*W+20,H+44),'white'); d=ImageDraw.Draw(im)
F=lambda n:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',n)
for j,l in enumerate((45,55)):
    px=(lo-8.04)*K*S+j*(W+20); py=(50.35-la)*S+44; q=(px>j*(W+20)+5)&(px<j*(W+20)+W-5)&(py>48)&(py<H+40)
    for u,v,g in sorted(zip(px[q],py[q],(m<=l)[q]),key=lambda r:r[2]): d.regular_polygon((u,v,6.5),6,fill='#0f8f80' if g else '#e2e2e2')
    d.text((j*(W+20)+8,8),'Both within %d min: %s residents'%(l,format(int(round(w[m<=l].sum(),-3)),',')),fill='black',font=F(22))
    for i,n in ((a,'Frankfurt'),(b,'Wiesbaden')):
        u=(X[i]/70.056-8.04)*K*S+j*(W+20); v=(50.35-Y[i]/111.32)*S+44; d.ellipse((u-8,v-8,u+8,v+8),fill='#b3261e',outline='white',width=2); d.text((u,v-26),n,fill='black',font=F(18),anchor='mm',stroke_width=3,stroke_fill='white')
im.save('ten-more.jpg',quality=82); print(im.size,[int(w[m<=l].sum()) for l in (45,50,55,60)])
