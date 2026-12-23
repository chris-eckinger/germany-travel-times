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
