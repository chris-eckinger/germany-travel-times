import numpy as np, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
from common import *; from matplotlib.colors import ListedColormap, BoundaryNorm
xy = tiles(); a, b = (np.fromfile(f'{S}/out/one{k}', '<f4') for k in (0, 3)); d = b - a; edge = [-1440, -120, -60, -30, -10, 10, 30, 60, 120, 1440]
c = ListedColormap(['#08306b', '#2171b5', '#6baed6', '#c6dbef', '#f2f2f2', '#fdd0a2', '#fd8d3c', '#d94801', '#7f2704']); f, ax = plt.subplots(figsize=(7, 8.6)); m = ax.scatter(xy[:, 1], xy[:, 0], c=d, s=.25, cmap=c, norm=BoundaryNorm(edge, 9), linewidths=0, rasterized=True)
ax.set_aspect('equal'); ax.axis('off'); ax.set_title('Sunday minus Monday-Thursday, from Kassel\nminutes longer (orange) or shorter (blue)', fontsize=11); f.colorbar(m, ax=ax, shrink=.5, ticks=edge[1:-1]); f.savefig(sys.argv[2], dpi=130, bbox_inches='tight')
print('Sunday against weekday: median', np.median(d), ' more than 30 min longer', (d > 30).mean(), ' more than 10 shorter', (d < -10).mean())
