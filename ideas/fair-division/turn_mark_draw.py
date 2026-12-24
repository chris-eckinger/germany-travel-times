# 1,000 residents of Germany and 41,000 possible meeting places, for workplaces.c (places as homes, residents as workplaces: the times are those of the way home).
#   python3 turn_mark_draw.py <folder of prepare.py with list.f32> <engine inputs> <target folder>
import numpy as np, sys
P, I, O = sys.argv[1:4]; r = np.random.default_rng(50); pop = np.fromfile(P + '/residents.u32', np.uint32).astype(float); la, lo = np.load(P + '/lat.npy'), np.load(P + '/lon.npy')
b = np.fromfile(I + '/tiles.bin', np.uint8); d = {}
for k in range(int(b[12:16].view(np.uint32)[0])):
    e = b[64 + 40 * k:104 + 40 * k]; name = bytes(e[:24]).rstrip(b'\0').decode()
    if name in ('latitude_e7', 'longitude_e7'): d[name] = np.frombuffer(b[int(e[32:36].view(np.uint32)[0]):].tobytes()[:4 * int(e[28:32].view(np.uint32)[0])], np.int32)
key = {q: i for i, q in enumerate(zip(d['latitude_e7'].tolist(), d['longitude_e7'].tolist()))}; idx = np.array([key.get(q, -1) for q in zip(np.round(la * 1e7).astype(int).tolist(), np.round(lo * 1e7).astype(int).tolist())]); pop[idx < 0] = 0
X = np.memmap(P + '/list.f32', np.float32, 'r').reshape(-1, len(la)); link = np.full(len(la), np.inf)
who = r.choice(len(pop), 1000, False, p=pop / pop.sum())
# places: in every square of about 10 km the best connected tiles for each of the places of the list, and the best connected 20,000 of the country
cell = np.floor(la * 11.1).astype(int) * 10000 + np.floor(lo * 7).astype(int); total = np.minimum(X, 2000).mean(0); total[idx < 0] = 9e9
o = np.lexsort((total, cell)); first = np.r_[True, cell[o][1:] != cell[o][:-1]]; start = np.maximum.accumulate(np.where(first, np.arange(len(o)), 0)); rank = np.arange(len(o)) - start
spread = o[(rank < 6) & (total[o] < 9e8)]; best = np.argsort(total)[:20000]; where = np.r_[who, np.setdiff1d(np.union1d(spread, best), who)]
idx[where].astype(np.int32).tofile(O + '/homes.i32'); idx[who].astype(np.int32).tofile(O + '/jobs.i32'); np.savez(O + '/draw.npz', who=np.c_[la[who], lo[who]], place=np.c_[la[where], lo[where]]); print(len(where), len(who))
