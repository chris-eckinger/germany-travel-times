# 256 busy, spread-out tiles as the atlas: the best served tile per cell of about 0.25 degrees, then farthest-first among the busy ones
from departures_at import *
dep = np.bincount(D['weekday']['hop_arrival_station'], minlength=400000); e = np.repeat(np.arange(len(la)), np.diff(t['access_offsets'])); score = np.zeros(len(la)); np.maximum.at(score, e, dep[t['access_stations']] * np.exp(-t['access_seconds'] / 300))
cell = np.round(la / .2).astype(int) * 1000 + np.round(lo / .3).astype(int); order = np.argsort(-score); _, i = np.unique(cell[order], return_index=True); c = order[np.sort(i)][:700]; xy = np.c_[la[c] * 111, lo[c] * 70]; s = [0]
while len(s) < 256: s.append((np.linalg.norm(xy[:, None] - xy[s][None], axis=2).min(1) * score[c] ** .15).argmax())
print(*c[s])
