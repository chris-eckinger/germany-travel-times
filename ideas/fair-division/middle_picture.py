# middle.png: python3 middle_picture.py <file written by middle_of_germany.py> middle.png
import numpy as np, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
z = np.load(sys.argv[1]); at, m, spots = z['at'], z['m'], z['spots']; steps = ['#0d366b', '#1c5cab', '#3987e5', '#86b6ef', '#cde2fb', '#ecebe7']; edge = [300, 330, 360, 420, 480]
g, a = p.subplots(figsize=(8.4, 9.8), dpi=150); g.patch.set_facecolor('#fcfcfb'); o = np.argsort(-m); a.scatter(at[o, 1], at[o, 0], s=2.2, c=np.array(steps)[np.searchsorted(edge, m[o])], lw=0, rasterized=True); a.set_aspect(1 / np.cos(np.radians(51))); a.axis('off')
clock = lambda x: f'{int(round(x))//60} h {int(round(x))%60:02d}'; box = dict(boxstyle='round,pad=.35', fc='#fcfcfb', ec='#c3c2b7', lw=1)
for i, text, xy, bold in ((spots[0], 'By train: Frankfurt\n{} on average', (6.0, 48.75), True), (spots[1], '"Short and fair": Fulda\n{}', (12.2, 49.75), False), (spots[3], 'On the map: Niederdorla\n{}', (12.6, 51.75), False)):
    a.plot(at[i, 1], at[i, 0], 'o', ms=15 if bold else 11, c='#eb6834', mec='#fcfcfb', mew=2, zorder=5); a.annotate(text.format(clock(m[i])), (at[i, 1], at[i, 0]), xy, ha='center', va='center', fontsize=12.5, weight='bold' if bold else 'normal', color='#0b0b0b', bbox=box, zorder=6, arrowprops=dict(arrowstyle='-', color='#52514e', lw=1.4, shrinkB=7))
a.set_title('Where is the middle of Germany?', fontsize=18, weight='bold', color='#0b0b0b', loc='left')
g.legend([p.Line2D([], [], marker='s', ls='', ms=11, c=k) for k in steps], ['under 5 h', '5-5½ h', '5½-6 h', '6-7 h', '7-8 h', 'over 8 h'], loc='lower center', ncol=6, frameon=False, fontsize=11, labelcolor='#0b0b0b', bbox_to_anchor=(.5, .035), handletextpad=.2)
g.text(.5, .022, 'Average time by public transport between the place and a resident of Germany, waiting included, Mon-Thu', ha='center', fontsize=10, color='#52514e'); g.subplots_adjust(bottom=.09, top=.94, left=.02, right=.98); g.savefig(sys.argv[2], facecolor=g.get_facecolor())
