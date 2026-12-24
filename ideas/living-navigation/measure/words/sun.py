"""The page's 15 colours in the sun: reflected light lies over the screen like a veil. Which steps become hard to tell apart (colour difference CIEDE2000)? No data needed."""
import numpy as np
rg=[("a5e68c","1f7a2c",2),("9ccdf7","0a2f6e",3),("ffe58f","d47800",2),("ffbdb3","42000b",4),("dcc6f7","2c0a58",4)]; N=['0-15','15-30','30-40','40-50','50-60','1-1.5 h','1.5-2','2-3','3-4','4-5','5-6','6-8','8-12','12-18','18-24']
h=lambda s:np.array([int(s[i:i+2],16) for i in (0,2,4)],float); C=np.array([h(p)+(h(s)-h(p))*j/(m-1) for p,s,m in rg for j in range(m)]); land=h("f2f3f0")
lin=lambda c:np.where(c/255<=.04045,c/255/12.92,((c/255+.055)/1.055)**2.4); M=np.array([[.4124,.3576,.1805],[.2126,.7152,.0722],[.0193,.1192,.9505]]); wt=M.sum(1)
def lab(c,veil):
    X=(lin(c)@M.T/wt+veil)/(1+veil); f=np.where(X>.008856,np.cbrt(X),7.787*X+16/116); return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def de(a,b):
    L1,a1,b1=a; L2,a2,b2=b; c=(np.hypot(a1,b1)+np.hypot(a2,b2))/2; G=.5*(1-np.sqrt(c**7/(c**7+25**7))); a1*=1+G; a2*=1+G; C1,C2=np.hypot(a1,b1),np.hypot(a2,b2); h1,h2=np.degrees(np.arctan2(b1,a1))%360,np.degrees(np.arctan2(b2,a2))%360; d=(h2-h1+180)%360-180; dH=2*np.sqrt(C1*C2)*np.sin(np.radians(d/2)); L=(L1+L2)/2; Cm=(C1+C2)/2; H=(h1+d/2)%360
    t=1-.17*np.cos(np.radians(H-30))+.24*np.cos(np.radians(2*H))+.32*np.cos(np.radians(3*H+6))-.2*np.cos(np.radians(4*H-63)); SL=1+.015*(L-50)**2/np.sqrt(20+(L-50)**2); SC=1+.045*Cm; SH=1+.015*Cm*t; R=-2*np.sqrt(Cm**7/(Cm**7+25**7))*np.sin(np.radians(60*np.exp(-((H-275)/25)**2))); x,y,z=(L2-L1)/SL,(C2-C1)/SC,dH/SH; return np.sqrt(x*x+y*y+z*z+R*y*z)
for o in (.68,.8,1):
    c=o*C+(1-o)*land
    for name,v in (('indoors',.01),('shade: screen 800, 10,000 lux',10000*.045/np.pi/800),('sun: bright phone 1500, 50,000 lux',50000*.045/np.pi/1500),('sun: ordinary phone 600, 50,000 lux',50000*.045/np.pi/600)):
        q=lab(c,v); D=np.array([[de(a.copy(),b.copy()) for b in q] for a in q]); la=lab(land,v); near=sorted((D[i,j],N[i]+' / '+N[j]) for i in range(15) for j in range(i)); g=[de(la.copy(),a.copy()) for a in q]
        print(f'tiles {100*o:.0f}% | {name}: neighbours on the scale: smallest {min(D[i,i+1] for i in range(14)):.0f}, middle {np.median([D[i,i+1] for i in range(14)]):.0f}; pairs under 5: {sum(a<5 for a,_ in near)}, under 10: {sum(a<10 for a,_ in near)}; closest:',', '.join(f'{b} {a:.1f}' for a,b in near[:5]),f'| palest against the land {min(g):.0f} ({N[int(np.argmin(g))]})')
