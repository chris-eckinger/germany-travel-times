"""The best-connected tile of every hexagon, for all countries (idea 5s).
    python3 well_connected.py W list OUT     writes OUT/well-connected-<level>.bin for hexagons of H3 resolution 7, 6, 5 and 4, and prints the sizes
    python3 well_connected.py W places       prints places still missing: groups that no reference place reaches (add them to picked.json and run every_tile again)
    python3 well_connected.py W test [,3]    how far the best tile of the list is behind the best of all tiles, for the test places of picked.json (,3: on Sundays)
W holds ids.bin (low, high, population: H3 ids of all tiles), tiles.bin, ranges.json (country: first tile, end), picked.json ({ref: [tile], test: {country: [tile]}}) and every/<tile>.<way> from every_tile.c.
Reference places: the tile with the most residents of every country, plus one for each area they do not reach. The tile chosen has the smallest sum of the average times from and to the reference places.
File: magic "WELLCON1", level u32, regions u32, mark of the numbers u32 (crc32 of the ids); then one deflated stream: per region with tiles, in the order of the region numbers, u16 region and u16 number of groups (planes), then per group u16 the chosen tile's place within its hexagon (planes; the digits below the level, 3 bits each), groups in tree order. No coordinates: the groups are those of shapes.bin."""
import numpy as np, sys, json, struct, zlib, os
W, what = sys.argv[1] + '/', sys.argv[2]
def stream(file, name):
    b = np.memmap(W + file, 'u1', 'r'); head = bytes(b[:4096])
    for e in range(struct.unpack_from('<I', head, 12)[0]):
        at = 64 + 40 * e
        if head[at:at + 24].rstrip(b'\0').decode() == name: size = head[at + 24]; c, o = struct.unpack_from('<II', head, at + 28); return np.frombuffer(b, {1: 'u1', 2: '<u2', 4: '<i4'}[size], c, o)
low, high = stream('ids.bin', 'low').astype('u4'), stream('ids.bin', 'high').astype('u4'); N = len(low)
region = (high >> 4) & 0xFFFF; place = (((high & 15).astype('u8') << 32 | low) >> 18).astype('u4'); key = region.astype('u8') << 18 | place; order = np.argsort(key, kind='stable'); sk = key[order]
picked = json.load(open(W + 'picked.json')); ranges = json.load(open(W + 'ranges.json')); BITS = {7: 6, 6: 9, 5: 12, 4: 15, 3: 18}
time = lambda t, way: np.fromfile(f'{W}every/{t}.{way}', '<u2')
def starts(level): g = sk >> np.uint64(BITS[level]); return np.r_[0, np.flatnonzero(np.diff(g)) + 1]
def total(places):
    s = np.zeros(N, 'u4')
    for t in places:
        for way in (0, 1): s += time(t, way)
    return s
def least(v, first):                      # tile with the smallest value of every group; among equals the first in tree order
    x = v[order]; m = np.minimum.reduceat(x, first); size = np.diff(np.r_[first, N]); hit = np.flatnonzero(x == np.repeat(m, size)); g = np.repeat(np.arange(len(first)), size)[hit]; return order[hit[np.r_[0, np.flatnonzero(np.diff(g)) + 1]]]
planes = lambda v, n: b''.join(((v >> (8 * i)) & 255).astype('u1').tobytes() for i in range(n))
def walks(list_):                         # size of the lists of walks of these tiles, coded as in the region files (blockOf in build_regions.mjs), without the page's new station numbers: about right only
    off, st, sec = stream('tiles.bin', 'access_offsets'), stream('tiles.bin', 'access_stations'), stream('tiles.bin', 'access_seconds').astype('i4'); counts, codes, added, seconds, recent, last = [], [], [], [], [], 0
    for t in list_:
        a, z = off[t], off[t + 1]; counts.append(z - a); before = 0
        for s, w in zip(st[a:z].tolist(), sec[a:z].tolist()):
            try: at = recent.index(s); codes.append(at); recent.pop(at)
            except ValueError: codes.append(255); d = s - last; added.append((d << 1) ^ (d >> 31)); last = s
            recent.insert(0, s); del recent[250:]; d = w - before; seconds.append((d << 1) ^ (d >> 31)); before = w
    return len(zlib.compress(b''.join((planes(np.array(counts), 1), planes(np.array(codes), 1), planes(np.array(added), 3), planes(np.array(seconds), 3))), 9))
if what == 'places':
    s = total(picked['ref']); full = 2 * 14400 * len(picked['ref']); w = stream('ids.bin', 'population').copy(); lost = s >= full; more = []
    print(f'{lost.mean():.2%} of the tiles, {np.maximum(w[lost], 0).sum()} residents not reached'); names = list(ranges.items())
    print('per country:', {c: int(lost[a:z].sum()) for c, (a, z) in names if lost[a:z].any()})
    lost_people = np.where(lost, w, 0); area = {}
    for t in np.argsort(-lost_people)[:3000]:
        if lost_people[t] > 0 and region[t] not in area: area[region[t]] = int(t)
    print('candidates, one per region:', list(area.values())[:20])
if what == 'list':
    s = total(picked['ref']); lost = s >= 2 * 14400 * len(picked['ref']); os.makedirs(sys.argv[3], exist_ok=True); mark = zlib.crc32(key.tobytes())
    for level in (7, 6, 5, 4):
        first = starts(level); k = least(s, first); r = region[k]; at = np.r_[0, np.flatnonzero(np.diff(r)) + 1]; assert (np.diff(r.astype(int)) >= 0).all()
        body = planes(r[at], 2) + planes(np.diff(np.r_[at, len(r)]), 2) + planes(place[k] & ((1 << BITS[level]) - 1), 2); data = b'WELLCON1' + struct.pack('<III', level, len(at), mark) + zlib.compress(body, 9)
        open(f'{sys.argv[3]}/well-connected-{level}.bin', 'wb').write(data); same = (k == order[first]).mean()
        print(f'H3 {level}: {len(k)} tiles, list {len(data) / 1000:.0f} kB, their walks {walks(k) / 1e6:.2f} MB, already the first tile {same:.0%}, no reference reaches {lost[k].mean():.1%}')
if what == 'test':
    kind = sys.argv[3] if len(sys.argv) > 3 else ''; ways = ('1',) if kind else ('1', '0'); known = {L: least(total(picked['ref']), starts(L)) for L in (7, 6, 5, 4)}; first = order[starts(7)]; rng = np.random.default_rng(1)
    reg = np.unique(region, return_inverse=True)[1]; R = reg.max() + 1
    print("country, way | people | behind the best (min), usual case and worst of 9 in 10: coarse tiles of today | the same and the places' own tiles | and list 7 | and list 6 | and list 5 | and list 7 in the 4 most promising regions only | best lies in these 4 regions")
    for c, places in picked['test'].items():
        for way in ways:
            if not os.path.exists(f'{W}every/{places[0]}.{way}{kind}'): continue
            V = np.array([time(t, way + kind) for t in places])
            for z in (2, 3, 5):
                q = []
                for _ in range(28):
                    g = rng.choice(len(V), z, replace=False); v = V[g].mean(0) / 10; b = v.min(); coarse = v[first]; own = min(coarse.min(), v[np.array(places)[g]].min())
                    m = np.full(R, 1e9); np.minimum.at(m, reg[first], coarse); top = np.argsort(m)[:4]; k = known[7][np.isin(reg[known[7]], top)]
                    q.append([coarse.min() - b, own - b] + [min(own, v[known[L]].min()) - b for L in (7, 6, 5)] + [min(own, v[k].min()) - b, v[np.isin(reg, top)].min() - b < .05])
                q = np.array(q); print(c, {'1': 'from', '0': 'to'}[way], '|', z, '|', ' | '.join(f'{np.median(q[:, i]):.1f}, {np.quantile(q[:, i], .9):.1f}' for i in range(6)), '|', f'{q[:, 6].mean():.0%}', flush=True)
    sizes = np.bincount(reg); print(f'tiles in a region: all, usual case {np.median(sizes):.0f}; list 7 {np.median(np.bincount(reg[known[7]], minlength=R)):.0f}')
