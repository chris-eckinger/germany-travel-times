# The same with real departures: all want to be there by a set hour, join up in one of the 49 cities and go on together.   python3 travel_together_real.py <folder with full0.i32 of last_way.c> ../../docs/lists.json
# Extra = how much earlier the friend has to leave home than alone, with the last connection in time each; at the joining place everybody is 5 minutes early.
import numpy as np, sys, json; F = np.fromfile(sys.argv[1] + '/full0.i32', np.int32).reshape(49, 49, 1824)[:, :, :1800] / 60; r = np.random.default_rng(151)                        # [to][from][minute of leaving], Monday to Thursday
names = [{'MESA München': 'München', 'TU Dresden': 'Dresden', 'Nürnberg-Erlangen-Fürth': 'Nürnberg'}.get(q['name'], q['name']) for q in json.load(open(sys.argv[2]))['lists'][0]['places']]
come = F + np.arange(1800); L = np.full((49, 49, 1800), -1, np.int16)                    # L[to, from, by]: latest minute of leaving that still arrives by then
for a in range(49):
    for b in range(49):
        by = np.full(1801, -1); t = np.ceil(come[a, b]).astype(int); ok = t < 1800; np.maximum.at(by, t[ok], np.flatnonzero(ok)); L[a, b] = np.maximum.accumulate(by[:1800])
clock = lambda m: f'{int(m)//60}:{int(m)%60:02d}'
def join(f, d, by):
    alone = L[d, f, by]; on = L[d, :, by].astype(int); at = np.arange(49); ready = np.maximum(on - 5, 0); first = np.stack([np.where(at == i, on, L[at, i, ready]) for i in f]); extra = (alone[:, None] - first).max(0)
    extra[(first < 0).any(0) | (at == d)] = 9999; return alone, on, first, extra
if __name__ == '__main__':
    for n in (2, 3, 4, 5):
        v = []; far = []
        for _ in range(2000):
            g = r.choice(49, n + 1, False); d, f = g[0], g[1:]
            if np.median(F[d, f], 1).min() < 120: continue
            row = []
            for by in (12 * 60, 14 * 60, 16 * 60, 18 * 60):
                alone, on, first, extra = join(f, d, by); row.append([np.where(extra <= x, by - on, 0).max() for x in (0, 15, 30, 45)])
            v.append(row)
        v = np.array(v); print(f'{n} friends, {len(v)} groups, four arrival hours: ' + '; '.join(f'at most {x} min earlier: together over 1 h {100*np.mean(v[:,:,k]>60):3.0f}%, over 2 h {100*np.mean(v[:,:,k]>120):3.0f}%, middle {np.median(v[:,:,k]):3.0f} min' for k, x in enumerate((0, 15, 30, 45))), flush=True)
    for f, d in ((['Köln', 'Stuttgart', 'Freiburg'], 'Berlin'), (['Hamburg', 'Dresden', 'Hannover'], 'Freiburg'), (['Berlin', 'Dresden', 'Rostock'], 'Stuttgart'), (['Stuttgart', 'München', 'Freiburg'], 'Rostock'), (['Köln', 'Nürnberg', 'Stuttgart'], 'Hamburg'), (['Hamburg', 'Köln', 'Berlin'], 'München')):
        i = np.array([names.index(q) for q in f]); e = names.index(d)
        for by in (14 * 60, 18 * 60):
            alone, on, first, extra = join(i, e, by); m = np.where(extra <= 30, by - on, 0).argmax()
            print(f'{", ".join(f)} to {d} by {clock(by)}:', 'nowhere' if extra[m] > 30 else f'join in {names[m]}, on at {clock(on[m])}; leave ' + ', '.join(f'{q} {clock(x)} (alone {clock(y)})' for q, x, y in zip(f, first[:, m], alone)))
