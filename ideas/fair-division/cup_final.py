# Is Berlin a fair place for the cup final? python3 cup_final.py <folder of collect_times.js, DAY=saturday DIRECTION=from EXTRA=cup_cities.json> cup_final.png
import numpy as np, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
D, OUT = sys.argv[1:3]; la, lo = [np.fromfile(f'{D}/{q}.i32', np.int32) / 1e7 for q in ('lat', 'lon')]; res = np.fromfile(D + '/residents.u32', np.uint32)
F = '''1985 Uerdingen Muenchen|1986 Muenchen Stuttgart|1987 Hamburg Stuttgart|1988 Frankfurt Bochum|1989 Dortmund Bremen|1990 Kaiserslautern Bremen|1991 Bremen Koeln|1992 Hannover Moenchengladbach|1993 Leverkusen Berlin|1994 Bremen Essen|1995 Moenchengladbach Wolfsburg|1996 Kaiserslautern Karlsruhe|1997 Stuttgart Cottbus|1998 Muenchen Duisburg|1999 Bremen Muenchen|2000 Muenchen Bremen|2001 Gelsenkirchen Berlin|2002 Gelsenkirchen Leverkusen|2003 Muenchen Kaiserslautern|2004 Bremen Aachen|2005 Muenchen Gelsenkirchen|2006 Muenchen Frankfurt|2007 Nuernberg Stuttgart|2008 Muenchen Dortmund|2009 Bremen Leverkusen|2010 Muenchen Bremen|2011 Gelsenkirchen Duisburg|2012 Dortmund Muenchen|2013 Muenchen Stuttgart|2014 Muenchen Dortmund|2015 Wolfsburg Dortmund|2016 Muenchen Dortmund|2017 Dortmund Frankfurt|2018 Frankfurt Muenchen|2019 Muenchen Leipzig|2020 Muenchen Leverkusen|2021 Dortmund Leipzig|2022 Leipzig Freiburg|2023 Leipzig Frankfurt|2024 Leverkusen Kaiserslautern|2025 Stuttgart Bielefeld|2026 Muenchen Stuttgart'''
F = [f.split() for f in F.split('|')]; C = sorted({c for f in F for c in f[1:]}); w = np.zeros(24); w[6:10] = w[16:20] = 1 / 2; w[10:16] = 1 / 6; w /= w.sum()
keep = np.flatnonzero(res > 0); LA, LO = la[keep], lo[keep]
T = {c: np.memmap(f'{D}/{c}.u16', np.uint16, 'r').reshape(-1, 24)[keep] @ w for c in C}
A, B = [np.array([T[f[i]] for f in F]) for i in (1, 2)]; m = (A + B).mean(0) / 2; gap = np.abs(A - B).mean(0); worse = np.maximum(A, B).mean(0)
ST = dict(Berlin=(52.5251, 13.3694), Frankfurt=(50.1071, 8.6638), Hannover=(52.3766, 9.7410), Kassel=(51.3127, 9.4476), Leipzig=(51.3455, 12.3821), Dortmund=(51.5178, 7.4593), Köln=(50.9430, 6.9589), Gelsenkirchen=(51.5047, 7.1023), Stuttgart=(48.7840, 9.1816), München=(48.1402, 11.5600), Hamburg=(53.5528, 10.0067), Nürnberg=(49.4456, 11.0826))
t = lambda v: f'{int(round(v))//60} h {int(round(v))%60:02d}'; i = {c: int(np.hypot((LA - a) * 111.2, (LO - b) * 70).argmin()) for c, (a, b) in ST.items()}
print(len(F), 'finals,', len(C), 'cities; average of both sides | longer trip | gap | finals in which both sides together are quicker than to Berlin | both sides quicker')
for c, j in sorted(i.items(), key=lambda q: m[q[1]]): b = i['Berlin']; print(f"{c:14s} {t(m[j])} | {t(worse[j])} | {gap[j]:.0f} | {(A[:, j] + B[:, j] < A[:, b] + B[:, b]).sum()} | {((A[:, j] < A[:, b]) & (B[:, j] < B[:, b])).sum()}")
j = m.argmin(); print('best tile', LA[j], LO[j], t(m[j])); j = worse.argmin(); print('shortest longer trip', LA[j], LO[j], t(worse[j]))
b = i['Berlin']; print('largest gaps in Berlin:'); [print('  ', F[q], t(A[q, b]), t(B[q, b])) for q in np.argsort(-np.abs(A[:, b] - B[:, b]))[:5]]
np.savez_compressed(OUT + '.npz', LA=LA.astype(np.float32), LO=LO.astype(np.float32), m=m.astype(np.float32), names=list(ST), at=[m[q] for q in i.values()], pos=list(ST.values()))
print('without the finals with a club from that city: this city / Berlin in the same finals'); same = {'Köln': 'Koeln', 'München': 'Muenchen', 'Nürnberg': 'Nuernberg'}
for c, j in i.items():
    if c == 'Berlin': continue
    q = [n for n, f in enumerate(F) if same.get(c, c) not in f[1:] and 'Berlin' not in f[1:]]; M = (A + B) / 2; print(f'  {c}: {len(q)} finals, {t(M[q, j].mean())} / {t(M[q, b].mean())}')
