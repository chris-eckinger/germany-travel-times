# One tile stands for its whole cell when zoomed out (web/regionmap.js on the branch claude/always-on-tiles). Which one? Now: the first in the numbering.
#     python3 stand-in.py FOLDER HOURS PLACES FIRST_TILE SOUTH NORTH      FOLDER: residents.bin, fine.bin, tiles.bin and the files of cells.cjs (c7, c8, crank)
import sys, struct
import numpy as np
folder, hours, places, start, south, north = sys.argv[1], sys.argv[2], list(map(int, sys.argv[3].split(','))), int(sys.argv[4]), float(sys.argv[5]), float(sys.argv[6])
P = np.fromfile(folder + '/residents.bin', np.int32); N = len(P); fine = np.fromfile(folder + '/fine.bin', np.uint8); raw = np.memmap(folder + '/tiles.bin', np.uint8); lat = np.frombuffer(raw[264:264 + 4 * N].tobytes(), np.int32) / 1e7 if N == 1619098 else None
if lat is None: o = struct.unpack_from('<I', raw[:64 + 40].tobytes(), 64 + 32)[0]; lat = np.frombuffer(raw[o:o + 4 * N].tobytes(), np.int32) / 1e7
keep = np.flatnonzero((np.arange(N) >= start) & (lat > south) & (lat < north)); P, fine = P[keep].astype(float), fine[keep]; rank = np.fromfile(folder + '/crank.bin', np.float64)[keep]; area = np.where(fine, 1 / 7, 1.); n = len(keep)
B = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1440]); steps = lambda v: np.digitize(v, B); H = np.memmap(hours, np.uint16).reshape(-1, N, 24); values = [H[p][keep][:, 6:22].mean(1) for p in places]
for r in (7, 8):
    _, cell = np.unique(np.fromfile(folder + '/c%d.bin' % r, np.int32)[keep], return_inverse=True); C = cell.max() + 1
    def chosen(*keys): o = np.lexsort((*keys, cell)); return o[np.unique(cell[o], return_index=True)[1]]
    ways = {'first in the numbering (now)': chosen(rank), 'most residents': chosen(rank, -P)}
    for name, pick in ways.items():
        rows = []
        for v in values:
            shown = v[pick][cell]; d = np.abs(steps(shown) - steps(v)); rows.append([100 * P[d == 0].sum() / P.sum(), 100 * P[d > 1].sum() / P.sum(), 100 * area[d == 0].sum() / area.sum()] + [area[shown < m].sum() / area[v < m].sum() for m in (60, 120, 360)])
        m = np.mean(rows, 0); print('resolution %d, %d cells, %-29s residents in their own colour %.1f%%, two or more off %.2f%%; land %.1f%%; looks reached in 1/2/6 h: %.2f / %.2f / %.2f of the truth' % (r, C, name, *m), flush=True)
    rows = []
    for v in values:
        w = np.bincount(cell, P, C); mean = np.where(w > 0, np.bincount(cell, P * v, C) / np.maximum(w, 1), 0); rows.append(100 * P[steps(mean)[cell] == steps(v)].sum() / P.sum())
    print('              mean weighted by residents, for comparison: %.1f%%' % np.mean(rows))
