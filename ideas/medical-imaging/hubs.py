# The tile with the most stops nearest to each hub, for the check of all countries. Writes the file p in the folder of all countries.
import sys, numpy as np, struct
S = sys.argv[1]
HUBS = '''Berlin 52.525 13.369;Koeln 50.943 6.959;Muenchen 48.140 11.558;Hamburg 53.553 10.006;Bruxelles 50.8357 4.3365;Amsterdam 52.3789 4.9003;Luxembourg 49.600 6.134;Koebenhavn 55.6727 12.5646;Aarhus 56.150 10.205;Stockholm 59.330 18.057;Goeteborg 57.7089 11.9734;Oslo 59.911 10.753;Bergen 60.390 5.333;Helsinki 60.1719 24.9414;Tampere 61.498 23.773;Tallinn 59.440 24.737;Riga 56.946 24.120;Vilnius 54.670 25.284;Praha 50.083 14.435;Brno 49.190 16.613;Bratislava 48.158 17.107;Kosice 48.722 21.268;Ljubljana 46.058 14.510;Bolzano 46.4967 11.3585;London 51.530 -0.123;Manchester 53.477 -2.230;Edinburgh 55.952 -3.189;Dublin 53.346 -6.249;Belfast 54.595 -5.917;Reykjavik 64.1375 -21.9270;Nicosia 35.170 33.360;Limassol 34.680 33.040'''.split(';')
b = open(S + '/tiles.bin', 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; o = {}
for e in range(n):
    at = 64 + 40 * e; nm = b[at:at + 24].rstrip(b'\0').decode(); c, off = struct.unpack_from('<II', b, at + 28)
    if nm != 'access_seconds': o[nm] = np.frombuffer(b, '<i4', c, off)
la, lo = o['latitude_e7'] / 1e7, o['longitude_e7'] / 1e7; out = []
for h in HUBS:
    name, y, x = h.split(); y, x = float(y), float(x); d = ((la - y) * 111) ** 2 + ((lo - x) * 111 * np.cos(np.radians(y))) ** 2; i = int(d.argmin()); out.append(i); print(name, i, round(d[i] ** .5, 2), 'km', o['access_offsets'][i + 1] - o['access_offsets'][i], 'stops')
open(S + '/p', 'w').write(' '.join(map(str, out)))
