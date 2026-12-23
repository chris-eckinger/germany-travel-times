# legs_by_day.py [--plant] FOLDER...: finds missing timetables by comparing every leg (stop to next stop) between the kinds of day.
# FOLDER is country-data/<country>/built (stations.bin, service-day-<kind>.bin, trip-facts-<kind>.tsv.gz if there).
# or a whole site as search inputs (weekday.bin ..., tiles.bin), with a box: FOLDER@south,west,north,east.
# A leg that runs on a Friday or a Saturday normally runs on the other weekdays too, about as often. Per area of about 10 km:
#   lost(a, b) = stops made on day b beyond those the same legs have on day a, as a share of day b.
# An area is named when that share is high and also well above the usual share of its country.
# --plant: removes services on purpose around random places, and counts how many of these gaps are found.
import sys, os, gzip, struct, zlib, collections, numpy as np
KINDS = ['weekday', 'friday', 'saturday', 'sunday']
TYPES = {(1, 0): 'u1', (2, 0): '<u2', (4, 0): '<u4', (4, 1): '<i4'}
PAIRS = [(0, 1), (0, 2), (0, 3), (1, 0), (2, 3)]                       # (day looked at, day it is compared with)
LIMIT = {(0, 1): .25, (0, 2): .30, (0, 3): .35, (1, 0): .25, (2, 3): .30}; LEAST = 100


def read(path, names):
    b = open(path, 'rb').read(); packed = struct.unpack_from('<I', b, 16)[0] == 1; out = {}
    for i in range(struct.unpack_from('<I', b, 12)[0]):
        e = b[64 + 40 * i:104 + 40 * i]; name = e[:24].rstrip(b'\0').decode()
        if name in names:
            count, offset, size = struct.unpack_from('<III', e, 28); q = b[offset:offset + size]
            out[name] = np.frombuffer(zlib.decompress(q) if packed else q, TYPES[e[24], e[25]], count)
    return out


class Country:
    def __init__(self, folder):
        folder, _, box = folder.partition('@')
        if os.path.exists(folder + '/tiles.bin'):                       # the whole site as handed out: a station stands where its nearest tile is
            t = read(folder + '/tiles.bin', ['latitude_e7', 'longitude_e7', 'access_offsets', 'access_stations', 'access_seconds']); n = t['access_stations'].max() + 1
            tile = np.repeat(np.arange(len(t['latitude_e7'])), np.diff(t['access_offsets'])); far = np.argsort(-t['access_seconds'].astype(int)); st = t['access_stations'][far]; tile = tile[far]
            self.la, self.lo = np.zeros(n + 1), np.zeros(n + 1); self.la[st] = t['latitude_e7'][tile] / 1e7; self.lo[st] = t['longitude_e7'][tile] / 1e7; self.offsets = None; del t, tile, far, st
        else:
            s = read(folder + '/stations.bin', ['latitude_e7', 'longitude_e7', 'name_offsets', 'names_utf8'])
            self.la, self.lo = s['latitude_e7'] / 1e7, s['longitude_e7'] / 1e7; self.offsets, self.names = s['name_offsets'], s['names_utf8'].tobytes()
        y0, x0, y1, x1 = map(float, box.split(',')) if box else (-90, -180, 90, 180); inside = (self.la > y0) & (self.la < y1) & (self.lo > x0) & (self.lo < x1) & (self.la != 0)
        wide = .1 / np.cos(np.radians(self.la.round()))
        self.area = np.unique(np.round(self.la / .1).astype(np.int64) * 100000 + np.round(self.lo / wide).astype(np.int64) + 50000, return_inverse=True)[1]
        self.areas = self.area.max() + 1; n = np.bincount(self.area); self.y, self.x = np.bincount(self.area, self.la) / n, np.bincount(self.area, self.lo) / n
        # Poles of one stop within about 300 m count as one place, so that another pole on another day is no difference.
        spot = np.unique(np.round(self.la / .003).astype(np.int64) * 1000000 + np.round(self.lo / .005).astype(np.int64) + 500000, return_inverse=True)[1].astype(np.int64)
        self.start, self.leg, self.at, self.trip, self.who, self.many = [], [], [], [], [], int(spot.max()) + 1
        for kind in KINDS:
            d = read(f'{folder}/service-day-{kind}.bin' if self.offsets is not None else f'{folder}/{kind}.bin', ['trip_first_station', 'trip_hops', 'hop_arrival_station'])
            hops, to = d['trip_hops'].astype(np.int64), np.minimum(d['hop_arrival_station'], len(self.la) - 1).astype(np.int64); first = np.cumsum(hops) - hops
            frm = np.empty_like(to); frm[1:] = to[:-1]; frm[first] = np.minimum(d['trip_first_station'], len(self.la) - 1); ok = inside[frm] & inside[to]
            trip = np.repeat(np.arange(len(hops)), hops)[ok]; self.trip.append(trip); self.start.append(first)
            self.leg.append(spot[frm[ok]] * self.many + spot[to[ok]]); self.at.append(self.area[to[ok]])
            facts = f'{folder}/trip-facts-{kind}.tsv.gz'
            self.who.append([tuple(l.rstrip('\n').split('\t')[i] for i in (3, 1)) for l in list(gzip.open(facts, 'rt', encoding='utf-8'))[1:]] if os.path.exists(facts) else None)
        self.legs, inverse = np.unique(np.concatenate(self.leg), return_inverse=True); cut = np.cumsum([len(l) for l in self.leg])[:-1]
        self.leg = np.split(inverse, cut); self.leg_area = np.zeros(len(self.legs), int)
        for l, a in zip(self.leg, self.at): self.leg_area[l] = a

    def measure(self, keep=None):
        N = np.array([np.bincount(l if keep is None or keep[i] is None else l[keep[i]], minlength=len(self.legs)) for i, l in enumerate(self.leg)], float)
        total = np.array([np.bincount(self.leg_area, n, self.areas) for n in N]); lost = {}
        for a, b in PAIRS: lost[a, b] = np.bincount(self.leg_area, np.maximum(0, N[b] - N[a]), self.areas) / np.maximum(1, total[b])
        return total, lost, N

    def flags(self, total, lost):
        out = {}
        for a, b in PAIRS:
            big = total[b] >= LEAST; usual = np.median(lost[a, b][big]) if big.any() else 0
            out[a, b] = big & (lost[a, b] > LIMIT[a, b] + usual)
        return out

    def town(self, area):
        if self.offsets is None: return ''
        s = np.where(self.area == area)[0]; words = collections.Counter(self.names[self.offsets[i]:self.offsets[i + 1]].decode('utf-8', 'replace') for i in s[:400]); return words.most_common(1)[0][0]

    def missing(self, area, a, b, N):
        if self.who[a] is None: return ''
        more = (N[b] - N[a] > 0) & (self.leg_area == area); pick = more[self.leg[b]]; trips = np.unique(self.trip[b][pick])
        count = collections.Counter(self.who[b][t] for t in trips); here = collections.Counter(self.who[a][t] for t in np.unique(self.trip[a][self.at[a] == area]))
        gone = collections.Counter({k: n - here[k] for k, n in count.items() if n > here[k]}); by = collections.Counter()
        for (o, l), n in gone.items(): by[o] += n
        return '; '.join(f'{o} {n} trips (' + ', '.join(f'{l} {here[p, l]}/{m}' for (p, l), m in collections.Counter({k: count[k] for k in gone if k[0] == o}).most_common(4)) + ')' for o, n in by.most_common(2))


def show(folder):
    c = Country(folder); total, lost, N = c.measure(); flagged = c.flags(total, lost); name = folder.rstrip('/').split('/')[-2] + ' ' + folder.partition('@')[2]
    print(f'\n=== {name}: {c.areas} areas; stops made {total.sum(1).astype(int)}; usual share ' + ', '.join(f'{KINDS[a][:3]}<{KINDS[b][:3]} {np.median(lost[a, b][total[b] >= LEAST]):.0%}' for a, b in PAIRS))
    for a, b in PAIRS:
        i = np.where(flagged[a, b])[0]; i = i[np.argsort(-(lost[a, b] * total[b])[i])]
        print(f'-- {KINDS[a]} lacks what {KINDS[b]} has: {len(i)} areas')
        for j in i[:12]: print(f'  {c.y[j]:.2f},{c.x[j]:.2f} {c.town(j)[:28]:28} {total[:, j].astype(int)} {lost[a, b][j]:.0%}  {c.missing(j, a, b, N)[:230]}')


def plant(folder, tries=40, seed=1):
    c = Country(folder); total, lost, _ = c.measure(); before = c.flags(total, lost); rng = np.random.default_rng(seed); name = folder.rstrip('/').split('/')[-2]
    good = np.where((total[0] >= 300) & ~before[0, 1] & ~before[0, 2] & ~before[0, 3])[0]
    old = lambda t: ((t[0] < .7 * np.maximum(t[2], t[3])) & (np.maximum(t[2], t[3]) >= 100)) | ((np.minimum(t[0], t[1]) < .5 * np.maximum(t[0], t[1])) & (t[:2].max(0) >= 100))
    for days, label in (((0,), 'Mon-Thu only'), ((0, 1), 'Mon-Thu and Friday')):
        for share in (1, .7, .5, .3):
            new = was = 0
            for area in rng.choice(good, min(tries, len(good)), replace=False):
                keep = [None] * 4; code = None
                for d in days:                                          # the same lines go on both days: lines are told apart by their first leg
                    key = c.leg[d][c.start[d]]; lucky = (key * 2654435761 % 4294967296) / 4294967296 < share
                    here = np.zeros(len(key), bool); here[c.trip[d][c.at[d] == area]] = True; keep[d] = ~(here & lucky)[c.trip[d]]
                t, l, _ = c.measure(keep); f = c.flags(t, l); new += f[0, 1][area] | f[0, 2][area] | f[0, 3][area]; was += old(t)[area]
            print(f'{name}: {label}, {share:.0%} of the lines removed: found {new} of {min(tries, len(good))}, by the older rule {was}', flush=True)


if __name__ == '__main__':
    for folder in [a for a in sys.argv[1:] if a != '--plant']: (plant if '--plant' in sys.argv else show)(folder)
