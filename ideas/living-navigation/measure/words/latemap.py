import numpy as np,os,subprocess
from PIL import Image,ImageDraw,ImageFont
from late2 import cliff,M
z=np.load('../../laser/all.npz'); la,lo=z['s_latitude_e7']/1e7,z['s_longitude_e7']/1e7; pop=z['s_population']; n=z['s_n']; off=z['s_off']; k=np.cos(np.radians(52.4)); gx,gy=9.7415,52.3768
x=(lo-gx)*111.32*k; y=(la-gy)*111.32; w=np.flatnonzero((abs(x)<44)&(abs(y)<37)&(pop>=20)&(n>0))
os.makedirs('hmap',exist_ok=True); os.chdir('hmap')
for f in ('hopsw.bin','feet-real.bin'):
    if not os.path.exists(f): os.symlink('../'+f,f)
np.r_[0,np.cumsum(n[w])].astype('<i4').tofile('homes-off.bin'); ix=np.concatenate([np.arange(off[i],off[i]+n[i]) for i in w]); z['s_access_stations'][ix].astype('<i4').tofile('homes-stop.bin'); z['s_access_seconds'][ix].astype('<i4').tofile('homes-sec.bin')
np.fromfile('../goals.bin','<i4')[[12]].tofile('g.bin'); subprocess.run(['../../late','247160','0','1','l.bin','g.bin','feet-real.bin'],check=True)
last,jump,day,at=cliff(np.fromfile('l.bin','<i2').reshape(len(w),M)); print(len(w),'tiles')
W,H,S=640,540,7.2; im=Image.new('RGB',(2*W,H+34),'white'); d=ImageDraw.Draw(im); font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
A=(['#1f8a2f','#8fdc7f','#9cc9f0','#4b78b8','#0b2f6b','#ffe08a','#d97a00','#ffc4bb'],[15,30,40,50,60,90,120],['to 15','to 30','to 40','to 50','to 60','to 90','to 120','more'],day,'Hannover Hbf to home, minutes by day'); 
C=(['#5b1a1a','#c0392b','#f0a030','#f7dc6f','#a9cce3','#1f4e79'],[22,23,24,25,26.5],['before 22','22 to 23','23 to 0','0 to 1','1 to 2:30','later'],np.where(jump<90,27,last),'Last trip home, Mon-Thu (before the longest gap)')
for g,(co,ed,la_,v,title) in enumerate((A,C)):
    for i in range(len(w)):
        px,py=g*W+W/2+x[w[i]]*S,H/2+10-y[w[i]]*S; d.ellipse((px-2.6,py-2.6,px+2.6,py+2.6),fill=co[np.searchsorted(ed,v[i],'right')])
    d.rectangle((g*W,0,g*W+W,26),fill='white'); d.text((g*W+10,4),title,fill='black',font=font); d.rectangle((g*W,H-2,g*W+W,H+34),fill='white'); st=(W-20)/len(co)
    for q,c in enumerate(co): d.rectangle((g*W+10+q*st,H+2,g*W+8+(q+1)*st,H+12),fill=c); d.text((g*W+10+q*st,H+14),la_[q],fill='black',font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13))
    d.ellipse((g*W+W/2-5,H/2+5,g*W+W/2+5,H/2+15),fill='black',outline='white',width=2)
im.save('../lasthome.png')
