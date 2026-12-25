"""residents.py PAGE OUT : every tile of the page: latitude, longitude, residents, area (km2), in Germany. PAGE: folder with regions.json (the page), OUT: .npz"""
import sys, os, json, struct, zlib, glob, numpy as np

import h3
page, out = sys.argv[1:3]; F = glob.glob(page + '/regions-*-*/')[0]
def streams(path):
    b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; d = {}
    for e in range(n):
        a = 64 + 40 * e; name = b[a:a+24].rstrip(b'\0').decode(); kind, count, first, size = struct.unpack_from('<4I', b, a + 24)
        d[name] = zlib.decompress(b[first:first+size]) if kind & 0x01000000 or True else b[first:first+size]
    return d
index = json.load(open(F + 'index.json'))['regions']; S = streams(F + 'shapes.bin'); cache = {}; P = []; ID = []; K = []
for r, R in enumerate(index):
    if not R['tiles']: continue
    s = np.frombuffer(S[str(r)], 'u1'); n = len(s) // 4; kinds = s[:n]; pos = np.cumsum(s[n:2*n].astype('u4') | s[2*n:3*n].astype('u4') << 8 | s[3*n:].astype('u4') << 16)
    new7 = np.r_[True, pos[1:] >> 6 != pos[:-1] >> 6]; new8 = np.r_[True, pos[1:] >> 3 != pos[:-1] >> 3]
    cls = {'a': np.flatnonzero(new7), 'b': np.flatnonzero(new8 & ~new7), 'c': np.flatnonzero(~new8)}; pop = np.zeros(n)
    for c, num in cls.items():
        if not len(num): continue
        if c == 'a':
            if R['a'] not in cache: cache[R['a']] = streams(F + R['a'])
            b = cache[R['a']][str(r)]
        else: b = streams(F + R[c])['block']
        b = np.frombuffer(b, 'u1'); m = len(num); assert int(b[0]) | int(b[3]) << 8 | int(b[6]) << 16 == m, (r, c)
        pop[num] = b[12:12+m] + 256. * b[12+m:12+2*m] + 65536. * b[12+2*m:12+3*m]
    small = kinds & 1; high = int(R['cell'], 16) >> 32
    res = np.where(small, 9, 8).astype('u8'); p = pos.astype('u8')
    hi = (high & 0x000FFFF0) | 0x08000000 | (res << np.uint64(20)) | (p >> np.uint64(14)); lo = ((p & np.uint64(0x3FFF)) << np.uint64(18)) | np.uint64(0x3FFFF) | np.where(small, 0, 7 << 18).astype('u8')
    ID.append(hi.astype('u8') << np.uint64(32) | lo); P.append(pop); K.append(kinds)
ID = np.concatenate(ID); P = np.concatenate(P); K = np.concatenate(K)
L = np.array([h3.cell_to_latlng(h3.int_to_str(int(i))) for i in ID]); A = np.where(K & 1, 0.105, 0.737)
print(len(P), 'tiles,', int(P.sum()), 'residents; Germany', int(P[K & 2 > 0].sum()), 'residents', round(A[K & 2 > 0].sum()), 'km2 (average cell size)')
np.savez(out, lat=L[:, 0], lon=L[:, 1], pop=P, area=A, de=(K & 2) > 0, id=ID)
