# districts.png: python3 districts_picture.py districts.csv <VG2500_KRS of the BKG, without ending> districts.png
import csv, sys, shapefile, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p; from matplotlib.path import Path; from matplotlib.patches import PathPatch
d = {r['district']: r for r in csv.DictReader(open(sys.argv[1], encoding='utf-8'))}; C = {'far': '#c2410c', 'other': '#f2a27a', 'level': '#dddcd6', 'seat': '#5598e7', 'none': '#f4f3ef'}
def kind(r): v, low, high = (int(r[q]) for q in ('difference', 'low_90', 'high_90')); return 'far' if v > 10 and low > 0 else 'other' if low > 0 else 'seat' if high < 0 else 'level'
g, f = p.subplots(figsize=(8.6, 10.6), dpi=150); g.patch.set_facecolor('#fcfcfb'); f.axis('off'); f.set_aspect(1); mid = {}; count = dict.fromkeys(C, 0)
for s in shapefile.Reader(sys.argv[2], encoding='utf-8').iterShapeRecords():
    a = s.record.as_dict(); q = s.shape; parts = list(q.parts) + [len(q.points)]; rural = 'reis' in a['BEZ'] and 'freie' not in a['BEZ'] and 'Stadt' not in a['BEZ']; k = kind(d[a['GEN']]) if rural and a['GEN'] in d else 'none'; count[k] += 1
    v = [x for i in range(len(parts) - 1) for x in q.points[parts[i]:parts[i + 1]]]; o = [c for i in range(len(parts) - 1) for c in [Path.MOVETO] + [Path.LINETO] * (parts[i + 1] - parts[i] - 2) + [Path.CLOSEPOLY]]
    f.add_patch(PathPatch(Path(v, o), fc=C[k], ec='#fcfcfb', lw=.7))
    if rural: b = q.bbox; mid[a['GEN']] = ((b[0] + b[2]) / 2, (b[1] + b[3]) / 2)
print(count); f.autoscale_view(); x0, x1 = f.get_xlim(); f.set_xlim(x0 - 150000, x1 + 230000); f.set_ylim(5190000, 6115000)
for n, at in (('Märkisch-Oderland', (1010000, 5935000)), ('Havelland', (890000, 6075000)), ('Steinfurt', (195000, 5885000)), ('Oder-Spree', (1035000, 5800000)), ('Elbe-Elster', (1010000, 5630000)), ('Birkenfeld', (238000, 5405000)), ('Konstanz', (450000, 5215000))):
    v = d[n]; text = f"{v['best_other_town'].split(' (')[0]}, not {v['seat']}\n{v['difference']} min quicker"
    f.annotate(text, mid[n], at, ha='center', va='center', fontsize=10.5, color='#0b0b0b', bbox=dict(boxstyle='round,pad=.3', fc='#fcfcfb', ec='#c3c2b7'), arrowprops=dict(arrowstyle='-', color='#52514e', lw=1.3), zorder=5)
g.text(.04, .965, 'Is your district\'s main town in the right place?', fontsize=17, weight='bold', color='#0b0b0b'); g.text(.04, .943, 'Which town do the residents of a rural district reach quickest by public transport, on average (waiting included, Mon-Thu)?', fontsize=9.6, color='#52514e')
g.legend([p.Rectangle((0, 0), 1, 1, fc=C[k], ec='#c3c2b7', lw=.6) for k in ('seat', 'level', 'other', 'far', 'none')], ['main town', 'too close to call', 'another town', 'another town, by over 10 min', 'city, or main town outside'], loc='lower center', ncol=3, frameon=False, fontsize=10.5, labelcolor='#0b0b0b', bbox_to_anchor=(.5, .025))
g.text(.5, .012, 'Borders: © BKG (2026), dl-de/by-2-0, simplified; towns: GeoNames, CC BY 4.0', ha='center', fontsize=8.5, color='#52514e'); g.subplots_adjust(left=.01, right=.99, top=.94, bottom=.085); g.savefig(sys.argv[3], facecolor=g.get_facecolor())
