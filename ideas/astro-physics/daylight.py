"""Idea 51: python3 -I daylight.py FOLDER : daylight left at the destination when leaving at 8, on the shortest, a middle and the longest day; 47 places, every 81st German tile.
FOLDER/out/ref0e = from the place, ref1e = to the place (weekday, minutes by hour of departure), in/tiles.bin (positions)."""
import sys, struct, numpy as np
S = sys.argv[1]; b = open(S + '/in/tiles.bin', 'rb').read(); o = {}
for e in range(struct.unpack_from('<I', b, 12)[0]):
    a = 64 + 40 * e; nm = b[a:a+24].rstrip(b'\0').decode(); k, c, f, s = struct.unpack_from('<4I', b, a + 24)
    if 'e7' in nm: o[nm] = np.frombuffer(b, '<i4', c, f)[::81] / 1e7
la, lo = o['latitude_e7'], o['longitude_e7']
def sun(day, zone, la=la, lo=lo):
    """sunrise and sunset in clock hours: upper edge of the sun with the usual bending of light, -0.833 degrees; good to a minute or two"""
    g = 2 * np.pi / 365 * (day - 1 + 0.5)
    eq = 229.18 * (0.000075 + 0.001868*np.cos(g) - 0.032077*np.sin(g) - 0.014615*np.cos(2*g) - 0.040849*np.sin(2*g))
    d = 0.006918 - 0.399912*np.cos(g) + 0.070257*np.sin(g) - 0.006758*np.cos(2*g) + 0.000907*np.sin(2*g) - 0.002697*np.cos(3*g) + 0.00148*np.sin(3*g)
    h = np.degrees(np.arccos(np.sin(np.radians(-0.833)) / (np.cos(np.radians(la)) * np.cos(d)) - np.tan(np.radians(la)) * np.tan(d)))
    noon = 12 - lo / 15 - eq / 60 + zone; return noon - h / 15, noon + h / 15
T0, T1 = (np.fromfile(S + f'/out/ref{d}e', '<u2').reshape(-1, len(la), 24).astype('f4') for d in (0, 1))
home = T0.mean(2).argmin(1); hhmm = lambda x: '%d:%02d' % divmod(round(x * 60), 60)
days = {'21 Dec': (355, 1), '21 Mar': (80, 1), '21 Jun': (172, 2)}
for n, (Y, X) in dict(Goerlitz=(51.15, 14.99), Aachen=(50.78, 6.08), Flensburg=(54.79, 9.43), Garmisch=(47.49, 11.10)).items(): print(n, {q: [hhmm(float(v)) for v in sun(*d, la=Y, lo=X)] for q, d in days.items()})
arrive = 8 + T0[:, :, 8] / 60; back = np.stack([h + T1[:, :, h] / 60 for h in range(24)], 2)
for need in (3, 4, 5):
    line = []
    for q, d in days.items():
        up, down = sun(*d); day = np.clip(down - np.maximum(arrive, up), 0, None)
        # home by midnight: a trip home that starts in the hour after dark or later and ends by 24 h
        late = np.minimum(np.ceil(down).astype(int), 23); ok = (back[:, :, :] <= 24) & (np.arange(24)[None, None] >= late[None, :, None]); ok = ok.any(2)
        A, B = day >= need, (day >= need) & ok; line.append('%s: %.0f%% (home the same evening %.0f%%)' % (q, 100 * A.mean(1).mean(), 100 * B.mean(1).mean()))
    print('at least', need, 'h of daylight there, share of tiles, mean of 47 places |', ' | '.join(line))
up, down = sun(*days['21 Dec']); mid = np.median(down); true = down - arrive >= 4; flat = mid - arrive >= 4
print('21 Dec: one sunset for all instead of the own one: %.1f%% of the tiles on the wrong side; spread of sunset %s to %s' % (100 * (true != flat).mean(), hhmm(down.min()), hhmm(down.max())))
for n, (Y, X) in dict(Berlin=(52.52, 13.40), Frankfurt=(50.11, 8.68), Hamburg=(53.55, 10), Muenchen=(48.14, 11.58)).items():
    p = np.hypot((la[home] - Y) * 111, (lo[home] - X) * 70).argmin(); print(n, 'nearest start %.0f km off' % np.hypot((la[home[p]] - Y) * 111, (lo[home[p]] - X) * 70), 'share with 4 h: ', ', '.join('%s %.0f%%' % (q, 100 * ((sun(*d)[1] - arrive[p]) >= 4).mean()) for q, d in days.items()), '| leaving at 6/7/8/9/10 on 21 Dec:', [round(100 * ((down - (h + T0[p, :, h] / 60)) >= 4).mean()) for h in (6, 7, 8, 9, 10)])
