# From the market square of Leipzig in 1909 and today, both averaged over the whole day with waiting.
#   leipzig.py start <inputs>  prints the start tile;  whole_day <inputs> <tile> <out>;  leipzig.py read <inputs> <GeoNames DE.txt> <out> [<table.npy>]
# Without a verdict on Meerane, Glauchau, Werdau, Zwickau, Reichenbach, Plauen and Hof: the line is closed between Goessnitz and Werdau until 20 February 2027.
# 1909: J. Riedel, dissertation Leipzig 1911, pages 60 and 61 (towns within today's Germany) and page 71 (areas). h.mm
import sys, numpy as np
do, I = sys.argv[1:3]
OLD = '''Wurzen 1.43;Crimmitschau 2.26;Werdau 2.42;Riesa 2.43;Oschatz 2.45;Meerane 2.46;Glauchau 3.01;Reichenbach im Vogtland 3.04;Zwickau 3.07;Dresden 3.30;Chemnitz 3.25;Döbeln 3.35;Plauen 3.52;Meissen 4.17;Freiberg 4.35;Pirna 4.43;Bautzen 4.58;Löbau 6.09;Annaberg-Buchholz 7.09;Zittau 7.26
Altenburg 1.46;Gera 3.13;Weimar 3.34;Greiz 3.52;Jena 4.13;Gotha 4.39;Saalfeld 5.06;Arnstadt 5.09;Eisenach 5.11;Rudolstadt 5.27;Sondershausen 6.17;Meiningen 7.11;Coburg 7.19
Köthen 2.55;Dessau 3.00;Bernburg 4.07;Zerbst 4.15;Helmstedt 5.58;Braunschweig 6.26;Wolfenbüttel 6.41
Delitzsch 1.49;Halle (Saale) 1.52;Bitterfeld-Wolfen 1.59;Zeitz 2.21;Weißenfels 2.22;Eilenburg 2.35;Merseburg 2.37;Naumburg 2.40;Wittenberg 3.02;Torgau 3.27;Aschersleben 3.53;Erfurt 3.55;Eisleben 4.01;Magdeburg 4.02;Halberstadt 4.42;Nordhausen 5.20;Quedlinburg 5.25;Stendal 6.04;Mühlhausen 6.13;Salzwedel 7.30
Berlin 4.14;Jüterbog 4.08;Finsterwalde 4.53;Potsdam 5.14;Cottbus 5.23;Forst 6.05;Lübben 6.07;Senftenberg 6.12;Eberswalde 6.14;Frankfurt (Oder) 6.38;Wittenberge 6.52;Angermünde 6.57
Görlitz 6.31;Hildesheim 7.14;Göttingen 7.16;Hannover 7.24;Uelzen 8.19;Celle 9.16;Hameln 9.07;Kassel 7.07;Fulda 7.41;Hanau 9.01;Frankfurt am Main 9.21;Marburg an der Lahn 10.31
Neustrelitz 7.50;Ludwigslust 8.18;Schwerin 9.15;Bremen 9.34;Hamburg 9.39;Stralsund 10.44
Hof 4.59;Bamberg 6.39;Marktredwitz 7.06;Nürnberg 7.39;Bayreuth 7.49;Schweinfurt 8.23;Weiden 8.42;Regensburg 8.54;Würzburg 9.21;Munich 10.56'''.replace('\n', ';').split(';')
OLD = {z.rsplit(' ', 1)[0]: int(z.rsplit(' ', 1)[1][:-3]) * 60 + int(z[-2:]) for z in OLD}; AREA = {1: 158, 2: 571, 3: 2240, 6: 25840, 9: 87370}
b = np.memmap(I + '/tiles.bin', np.uint8, 'r'); d = {}
for k in range(int(b[12:16].view(np.uint32)[0])):
    e = np.array(b[64 + 40 * k:104 + 40 * k]); at, n = int(e[32:36].view(np.uint32)[0]), int(e[28:32].view(np.uint32)[0]); name = bytes(e[:24]).rstrip(b'\0').decode()
    if name in ('latitude_e7', 'longitude_e7'): d[name] = np.frombuffer(b[at:at + n * 4].tobytes(), np.int32) / 1e7
la, lo = d['latitude_e7'], d['longitude_e7']; km = lambda y, x: np.hypot((la - y) * 111.2, (lo - x) * 111.2 * np.cos(np.radians(y))); MARKT = (51.3406, 12.3747)
if do == 'start': print(int(km(*MARKT).argmin())); sys.exit()
best = {}
for z in open(sys.argv[3], encoding='utf8'):
    z = z.split('\t'); n = {'Köthen (Anhalt)': 'Köthen', 'Naumburg (Saale)': 'Naumburg', 'Lutherstadt Wittenberg': 'Wittenberg', 'Forst (Lausitz)': 'Forst', 'Dessau-Roßlau': 'Dessau', 'Bitterfeld': 'Bitterfeld-Wolfen', 'Weiden in der Oberpfalz': 'Weiden', 'Marburg': 'Marburg an der Lahn', 'Meißen': 'Meissen', 'Lutherstadt Eisleben': 'Eisleben', 'Nuremberg': 'Nürnberg', 'Hanau am Main': 'Hanau', 'Saalfeld/Saale': 'Saalfeld', 'Halle': 'Halle (Saale)', 'Bernburg (Saale)': 'Bernburg', 'Hildesheim ': 'Hildesheim', 'Reichenbach/Vogtland': 'Reichenbach im Vogtland', 'Frankfurt an der Oder': 'Frankfurt (Oder)', 'Mühlhausen/Thüringen': 'Mühlhausen', 'Lübben (Spreewald)': 'Lübben', 'Lubben': 'Lübben', 'Hannover': 'Hannover', 'Hanover': 'Hannover', 'Lubnjow': 'Lübben', 'Grodk': 'Spremberg', 'Hansestadt Salzwedel': 'Salzwedel', 'Eisleben Lutherstadt': 'Eisleben'}.get(z[1], z[1])
    if z[6] == 'P' and n in OLD and int(z[14]) > best.get(n, (0,))[0]: best[n] = (int(z[14]), float(z[4]), float(z[5]))
print('not found:', set(OLD) - set(best)); M = np.fromfile(sys.argv[4], np.float32).reshape(-1, 2); R = []
for t in OLD:
    if t not in best: continue
    near = np.flatnonzero(km(*best[t][1:]) < 2.5); q = M[near, 0].min(); s = M[near, 1].min(); D = km(*MARKT); R.append((OLD[t], q, s, D[near].min(), best[t][1], best[t][2])); print(f'{t}|{OLD[t] // 60}:{OLD[t] % 60:02d}|{int(q) // 60}:{int(q) % 60:02d}|{OLD[t] / q:.2f}|shortest {s:.0f}|km {D[near].min():.0f}')
R = np.array(R); r = R[:, 0] / R[:, 1]; print(len(R), 'towns; times as fast: middle', round(float(np.median(r)), 2), 'range', r.min().round(2), r.max().round(2), '| rank agreement then/now', round(float(np.corrcoef(R[:, 0].argsort().argsort(), R[:, 1].argsort().argsort())[0, 1]), 3), 'then/km', round(float(np.corrcoef(R[:, 0].argsort().argsort(), R[:, 3].argsort().argsort())[0, 1]), 3))
near = R[:, 3] < 60; print('under 60 km', np.median(r[near]).round(2), 'over 120 km', np.median(r[R[:, 3] > 120]).round(2)); KM2 = 357600 / 1619098      # Germany's area over the number of its tiles
for h in AREA: a = (M[:, 0] <= h * 60).sum() * KM2; print(h, 'hours: 1909', AREA[h], 'km2; today', round(a), 'km2, times', round(a / AREA[h], 2))
if len(sys.argv) > 5:
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
    ink, soft, red, blue, paper = '#0b0b0b', '#52514e', '#eb6834', '#0d366b', '#fcfcfb'; N = [t for t in OLD if t in best]; big = sorted(range(len(N)), key=lambda i: -best[N[i]][0])[:15]; show = [sorted(big, key=lambda i: R[i, 0])]
    g, a = p.subplots(figsize=(9.6, 7.4), facecolor=paper); a.set_facecolor(paper); y = 0; f = lambda t: f'{int(t) // 60}:{int(t) % 60:02d}'
    for title, group in zip(('The 15 largest towns of the old table',), show):
        a.text(-2.35, y, title, fontsize=12, weight='bold', color=ink, va='center'); y += 1
        for i in group:
            o, q = R[i, 0] / 60, R[i, 1] / 60; a.plot([o, q], [y, y], color='#c9c8c2', lw=2.5, zorder=1); a.plot(o, y, 'o', ms=9, color=blue, zorder=3); a.plot(q, y, 'o', ms=9, color=red, zorder=3); hi, lo_ = (o, q) if o > q else (q, o)
            a.text(-2.35, y, {'Munich': 'München', 'Halle (Saale)': 'Halle', 'Frankfurt am Main': 'Frankfurt', 'Meissen': 'Meißen', 'Reichenbach im Vogtland': 'Reichenbach (Vogtland)'}.get(N[i], N[i]), fontsize=11.5, color=ink, va='center'); a.text(hi + .17, y, f(hi * 60 + 1e-6), fontsize=10.5, color=soft, va='center'); a.text(lo_ - .17, y, f(lo_ * 60 + 1e-6), fontsize=10.5, color=soft, va='center', ha='right'); y += 1
        y += .6
    a.set_ylim(y - .3, -.8); a.set_xlim(-2.4, 11.9); a.axis('off'); g.subplots_adjust(.04, .14, .99, .83)
    g.text(.045, .95, 'From Leipzig, 1909 and today', fontsize=20, weight='bold', color=ink); g.text(.045, .905, 'Average travel time in hours if you set off at any moment of the day or night. Waiting is included.', fontsize=12, color=soft)
    for x, c, w in ((.055, blue, '1909'), (.155, red, 'today')): a.plot(x, .86, 'o', ms=9, color=c, transform=g.transFigure, clip_on=False); g.text(x + .015, .86, w, fontsize=12, color=ink, va='center')
    g.text(.045, .02, '1909: J. Riedel, dissertation, Leipzig 1911, pages 60 and 61. From the market square to the town\'s station.\nToday: Thursday, 7 January 2027. Timetable data: DELFI e.V., provided by gtfs.de, CC BY 4.0, modified. Walks: © OpenStreetMap contributors, ODbL.\nBuilding works between Berlin and Hannover until December 2027 can make some trips longer than usual.', fontsize=8.8, color=soft, linespacing=1.5, va='bottom'); g.savefig(sys.argv[5], dpi=160, facecolor=paper)
