# horse.png: python3 horse_picture.py <folder with horse.npz, Germany> <the same, France> horse.png
import numpy as np, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
g, f = p.subplots(figsize=(8.6, 5.6), dpi=150); g.patch.set_facecolor('#fcfcfb'); f.set_facecolor('#fcfcfb'); e = np.arange(0, 56, 5); x = (e[:-1] + e[1:]) / 2
def line(folder, colour):
    z = np.load(folder + '/horse.npz'); y = [np.median(z['t'][(z['km'] >= a) & (z['km'] < b)]) / 60 for a, b in zip(e[:-1], e[1:])]; f.plot(x, y, color=colour, lw=2.4, marker='o', ms=5, mec='#fcfcfb'); print(folder[-3:], np.round(y, 2)); return y
G, F = line(sys.argv[1], '#2a78d6'), line(sys.argv[2], '#eb6834'); h = x * 1.3 / 8; f.plot(x, h, color='#52514e', lw=2.4, ls=(0, (5, 2)))
f.text(x[-1] + .8, h[-1], 'Horse\n(8 km/h)', va='center', fontsize=11.5, color='#0b0b0b'); f.text(x[-1] + .8, F[-1], 'France', va='center', fontsize=11.5, color='#0b0b0b'); f.text(x[-1] + .8, G[-1], 'Germany', va='center', fontsize=11.5, color='#0b0b0b')
f.set_xlim(0, 60); f.set_ylim(0, 9); f.set_xticks(range(0, 56, 10)); f.set_xticklabels([f'{v} km' for v in range(0, 56, 10)]); f.set_yticks(range(0, 10, 2)); f.set_yticklabels([f'{v} h' if v else '' for v in range(0, 10, 2)]); f.grid(axis='y', color='#e1e0d9', lw=.8); f.set_axisbelow(True); [f.spines[s].set_visible(False) for s in ('top', 'right', 'left')]; f.spines['bottom'].set_color('#c3c2b7'); f.tick_params(length=0, colors='#52514e', labelsize=10.5)
g.text(.05, .945, 'To the district\'s main town: by public transport or on horseback?', fontsize=15, weight='bold', color='#0b0b0b'); g.text(.05, .9, 'Middle travel time of residents by straight-line distance; waiting for a departure included, 6 am to 8 pm, Mon-Thu', fontsize=9.8, color='#52514e')
g.subplots_adjust(left=.07, right=.97, top=.86, bottom=.09); g.savefig(sys.argv[3], facecolor=g.get_facecolor())
