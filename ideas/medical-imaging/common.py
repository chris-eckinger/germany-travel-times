# Shared by the trials of this folder: colour steps, hour weights, reading what sample.c wrote. S = working folder.
import numpy as np, sys, struct
S = sys.argv[1]
B = np.array([15, 30, 40, 50, 60, 90, 120, 180, 240, 300, 360, 480, 720, 1080, 1439.99])
step = lambda v: np.searchsorted(B, v, 'left')
def weights(parts):
    w = np.zeros(24)
    for hours, x in parts: w[list(hours)] += x / len(hours)
    return w / w.sum()
M, D, E, N = range(6, 10), range(10, 16), range(16, 20), [20, 21, 22, 23, 0, 1, 2, 3, 4, 5]
WEIGHTS = {'overall': weights([(M, 2), (D, 1), (E, 2)]), 'morning': weights([(M, 1)]), 'day': weights([(D, 1)]), 'evening': weights([(E, 1)]), 'night': weights([(N, 1)]),
           'with night': weights([(M, 2), (D, 1), (E, 2), (N, 1)]), 'one hour, 7': weights([([7], 1)]), 'one hour, 22': weights([([22], 1)])}
def field(name):                      # [place][tile][24], places in the order of the file p
    parts = [np.fromfile(f'{S}/out/{name}.{i}', '<u2').reshape(-1, 19989, 24) for i in range(3)]
    out = np.empty((sum(map(len, parts)),) + parts[0].shape[1:], 'u2')
    for i in range(3): out[i::3] = parts[i]
    return out
def tiles():
    b = open(S + '/in/tiles.bin', 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; o = {}
    for e in range(n):
        at = 64 + 40 * e; nm = b[at:at + 24].rstrip(b'\0').decode(); c, off = struct.unpack_from('<II', b, at + 28)
        if 'e7' in nm: o[nm] = np.frombuffer(b, '<i4', c, off) / 1e7
    return np.c_[o['latitude_e7'] * 110.6, o['longitude_e7'] * 111.3 * np.cos(np.radians(51))]
P = np.array(list(map(int, open(S + '/p').read().split())))
def train_stations(folder):           # real train stations out of W/in/weekday.bin and the names in folder: 30 trains a day, or 12 if there are more trains than buses or the name says station (some buses are marked as trains; a main station has more buses than trains)
    import re
    rd = lambda x, t: np.fromfile(f'{folder}/{x}', t); off, txt = rd('name_offsets', '<u4'), open(f'{folder}/names_utf8', 'rb').read(); names = [txt[off[i]:off[i + 1]].decode() for i in range(len(off) - 1)]
    b = np.memmap(S + '/in/weekday.bin', 'u1', 'r'); head = bytes(b[:4096]); a = {}
    for e in range(struct.unpack_from('<I', head, 12)[0]):
        at = 64 + 40 * e; c, o = struct.unpack_from('<II', head, at + 28)
        if c: a[head[at:at + 24].rstrip(b'\0').decode()] = np.frombuffer(b, {1: 'u1', 2: '<u2', 4: '<i4'}[head[at + 24]], c, o)
    mode = np.repeat(a['trip_mode'], a['trip_hops'].astype(int)); trains, buses = (np.bincount(a['hop_arrival_station'][mode == k], minlength=len(names)) for k in (2, 0))
    says = np.array([bool(re.search(r'[Bb]ahnhof|Hbf|Bhf|\bBf\b', x)) and not re.search('Bushalt|ZOB|Busbahnhof', x) for x in names])
    k = np.flatnonzero((trains >= 30) | (trains >= 12) & ((trains > buses) | says)); return k, trains[k], names, np.c_[rd('latitude_e7', '<i4') / 1e7 * 110.6, rd('longitude_e7', '<i4') / 1e7 * 111.3 * np.cos(np.radians(51))]
