import sys,coupled,numpy as np
from collections import Counter
for c in sys.argv[1:]:
    R=coupled.study(c);L=[r for r in R if r[3]>=2];s=coupled.gaps.load(c)[0];name=lambda i:bytes(s['names_utf8'][s['name_offsets'][i]:s['name_offsets'][i+1]]).decode()
    for k,n in Counter((name(r[4]),name(r[5]),name(r[6]),name(r[8]),r[3]) for r in L).most_common(14):print('   ',n,'x',' | '.join(map(str,k)),'| +%.0f'%np.median([r[0] for r in L if (name(r[4]),name(r[5]),name(r[6]),name(r[8]),r[3])==k]))
    print('   2 or more hops:',len(L))
