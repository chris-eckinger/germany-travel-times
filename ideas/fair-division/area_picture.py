# nearest_of_many.png: python3 area_picture.py <numbers with list.f32> ../../docs/lists.json nearest_of_many.png
import numpy as np, sys, json, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p; from matplotlib.colors import ListedColormap, BoundaryNorm
P = sys.argv[1]; c = json.load(open(sys.argv[2]))['lists'][0]['places']; T = np.fromfile(P + '/list.f32', np.float32).reshape(49, -1)[:, ::2]; la, lo = np.load(P + '/lat.npy')[::2], np.load(P + '/lon.npy')[::2]
steps = ['#0d366b', '#1c5cab', '#3987e5', '#86b6ef', '#cde2fb', '#ecebe7']; edge = [30, 60, 90, 120, 180]; g, a = p.subplots(figsize=(8, 9.4), dpi=150); g.patch.set_facecolor('#fcfcfb')
a.scatter(lo, la, s=.6, c=np.array(steps)[np.searchsorted(edge, T.min(0))], lw=0, rasterized=True); a.set_aspect(1 / np.cos(np.radians(51))); a.axis('off')
a.set_title('How long to the quickest of 49 places?', fontsize=17, weight='bold', color='#0b0b0b', loc='left'); a.scatter([q['longitude'] for q in c], [q['latitude'] for q in c], s=20, c='#eb6834', edgecolors='#fcfcfb', lw=.8, zorder=4)
h = [p.Line2D([], [], marker='s', ls='', ms=11, c=k) for k in steps] + [p.Line2D([], [], marker='o', ls='', ms=7, c='#eb6834')]
g.legend(h, ['under 30 min', '30-60', '60-90', '1.5-2 h', '2-3 h', 'over 3 h', 'one of the places'], loc='lower center', ncol=4, frameon=False, fontsize=11, labelcolor='#0b0b0b'); g.subplots_adjust(bottom=.09, top=.94, left=.02, right=.98)
g.savefig(sys.argv[3], facecolor=g.get_facecolor())
