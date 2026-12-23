"""Candidates for the note on the card: towns.py <results of country.py ...>. A town of 5,000 people or more (or marked as a town) where at least 3 lines and
30% of the drawn ones are missing and at least 3 have mostly unserved stops; volunteers' buses, taxis, shuttles and tours do not count. Same form as in the trial of the card."""
import sys,re,csv,os
OUT=re.compile(r'b[üu]rgerbus|taxi|shuttle|navette|kutsche|disney|main street|tour\b|inseltaxi|vervoersvereniging|wijkbus|pendelbus|werkverkehr|expo|bahn: ',re.I)
for f in sys.argv[1:]:
    R=[]
    for r in csv.DictReader(open(f),delimiter='\t',quoting=csv.QUOTE_NONE):
        co=r[[k for k in r if k.startswith('company')][0]];n=u=0
        for part in co.split('; '):
            if OUT.search(part):continue
            x=re.findall(r'\((\d+)%, (\d+)%\)',part);n+=len(x);u+=sum(int(b)>=50 for _,b in x)
        if n>=3 and u>=3 and n>=.3*int(r['lines on the map']) and (not r['residents'] or int(r['residents'])>=5000):R.append((r['town'],float(r['latitude']),float(r['longitude']),int(r['km around the middle']),n,int(r['lines on the map']),re.sub(r' \(\d+%, \d+%\)','',co)))
    print(f"\n{os.path.basename(f)[:-4]}: {len(R)}")
    for n,y,x,k,m,l,co in R:print(f'["{n}", {y}, {x}, {k}]  {m} of {l}  {co[:150]}')
