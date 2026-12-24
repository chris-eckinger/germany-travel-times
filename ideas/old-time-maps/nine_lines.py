# One main line per country: the best express of 1888 and the fastest direct train today, both from station to station.
#   nine_lines.py direct <inputs> <text file> <country> ...
#   nine_lines.py picture <text files of the runs> ... <picture>
# 1888: Foxwell and Farrer, Express Trains, English and Foreign, London 1889, pages 6, 99, 100, 110, 122, 143, 144, 147, 158: departure to arrival. No wait before the start, then or today.
import sys, numpy as np
L = {'Ireland': ('Dublin', 'Cork', 245, [(53.3464, -6.2947)], [(51.9018, -8.4583)]), 'Great Britain': ('London', 'Edinburgh', 510, [(51.5308, -.1238)], [(55.9520, -3.1890)]),
     'France': ('Paris', 'Bordeaux', 512, [(48.8409, 2.3200), (48.8423, 2.3650)], [(44.8260, -.5560)]), 'Belgium': ('Oostende', 'Brussel', 115, [(51.2283, 2.9253)], [(50.8357, 4.3365), (50.8455, 4.3571), (50.8604, 4.3617)]),
     'Netherlands': ('Rotterdam', 'Amsterdam', 70, [(51.9249, 4.4690)], [(52.3789, 4.9003)]), 'Germany': ('Berlin', 'Hamburg', 269, [(52.5251, 13.3694)], [(53.5527, 10.0066)]),
     'Czechia': ('Praha', 'Brno', 255, [(50.0833, 14.4353), (50.0878, 14.4335)], [(49.1907, 16.6128)]), 'Denmark': ('Odense', 'København', 260, [(55.4017, 10.3868)], [(55.6728, 12.5646)]),
     'Sweden': ('Stockholm', 'Malmö', 800, [(59.3302, 18.0580)], [(55.6091, 13.0007)])}
f = lambda t: f'{int(round(t)) // 60}:{int(round(t)) % 60:02d}'
if sys.argv[1] == 'direct':
    I, out, want = sys.argv[2], open(sys.argv[3], 'w'), sys.argv[4:]
    def load(name, wanted):
        b, d = np.memmap(I + '/' + name, np.uint8, 'r'), {}
        for k in range(int(b[12:16].view(np.uint32)[0])):
            e = np.array(b[64 + 40 * k:104 + 40 * k]); at, size = (int(e[i:i + 4].view(np.uint32)[0]) for i in (32, 36)); stream = bytes(e[:24]).rstrip(b'\0').decode()
            if stream in wanted: d[stream] = np.frombuffer(b[at:at + size].tobytes(), {1: np.uint8, 2: np.uint16, 4: np.int32}[e[24]])
        return d
    t = load('tiles.bin', ('latitude_e7', 'longitude_e7', 'access_offsets', 'access_stations', 'access_seconds')); w = load('weekday.bin', ('trip_first_station', 'trip_start_time', 'trip_hops', 'hop_arrival_station', 'hop_ride', 'hop_dwell'))
    la, lo = t['latitude_e7'] / 1e7, t['longitude_e7'] / 1e7; end = np.cumsum(w['trip_hops'].astype(np.int64)); first = end - w['trip_hops']; stop = w['hop_arrival_station']; ride, dwell = w['hop_ride'], w['hop_dwell']
    def near(places):  # the platforms: stops within 12 minutes' walk more than the nearest one, from the tile next to the station
        found = []
        for y, x in places: q = np.hypot((la - y) * 111.2, (lo - x) * 111.2 * np.cos(np.radians(y))).argmin(); a = slice(t['access_offsets'][q], t['access_offsets'][q + 1]); s = t['access_seconds'][a]; found.append(t['access_stations'][a][s <= int(s.min()) + 720])
        return np.concatenate(found)
    for c in want:
        A, best = near(L[c][3]), []
        for i in np.flatnonzero(np.isin(stop, near(L[c][4]))):
            k = np.searchsorted(end, i, 'right'); b = first[k]; on = np.flatnonzero(np.isin(np.r_[w['trip_first_station'][k], stop[b:i]], A))
            if len(on): j = b + on[-1]; best.append((int(ride[j:i + 1].sum(dtype=np.int64) + dwell[j:i].sum(dtype=np.int64)) / 60, int(i - j), w['trip_start_time'][k] // 3600))
        best.sort(); print(c, L[c][0], L[c][1], '1888', f(L[c][2]), 'today', f(best[0][0]), 'next', [f(x[0]) for x in best[1:4]], 'middle of', len(best), f(best[len(best) // 2][0]), 'times as fast', round(L[c][2] / best[0][0], 2)); print(c, best[0][0], sep='\t', file=out)
    sys.exit()
now = {z.split('\t')[0]: float(z.split('\t')[1]) for p in sys.argv[2:-1] for z in open(p)}; assert set(now) == set(L)
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as p
ink, soft, red, blue, paper = '#0b0b0b', '#52514e', '#eb6834', '#0d366b', '#fcfcfb'; g, a = p.subplots(figsize=(10.4, 6.9), facecolor=paper); a.set_facecolor(paper)
for y, c in enumerate(sorted(L)):
    o, q = L[c][2] / 60, now[c] / 60; a.plot([q, o], [y, y], color='#c9c8c2', lw=2.5, zorder=1); a.plot(o, y, 'o', ms=9, color=blue, zorder=3); a.plot(q, y, 'o', ms=9, color=red, zorder=3); a.text(o + .2, y, f(o * 60), fontsize=11, color=soft, va='center'); a.text(q - .2, y, f(q * 60), fontsize=11, color=soft, va='center', ha='right')
    a.text(-7.3, y - .02, c, fontsize=12, weight='bold', color=ink, va='center'); a.text(-4.85, y - .02, f'{L[c][0]} to {L[c][1]}', fontsize=12, color=ink, va='center')
a.set_xlim(-7.4, 14.6); a.set_ylim(len(L) - .5, -.6); a.axis('off'); g.subplots_adjust(.03, .2, .99, .8)
g.text(.034, .93, 'One line per country, 1888 and today', fontsize=20, weight='bold', color=ink); g.text(.034, .888, 'The best express of 1888 and the fastest direct train today, station to station, in hours and minutes.', fontsize=12, color=soft)
for x, col, w in ((.042, blue, '1888'), (.13, red, 'today')): a.plot(x, .838, 'o', ms=9, color=col, transform=g.transFigure, clip_on=False); g.text(x + .014, .838, w, fontsize=12, color=ink, va='center')
g.text(.034, .012, '1888: Foxwell and Farrer, Express Trains, English and Foreign, London 1889. Denmark: with a ship across the Great Belt. France: a luxury train, twice a week.\n'
    'Today: a Thursday in January 2027. Timetables: Rejseplan (CC BY 4.0), Oběhy with PID, IDS JMK and DELFI (CC BY 4.0), De Lijn, STIB-MIVB, LETEC, NMBS-SNCB (CC BY 4.0),\n'
    'OVapi (CC0), Samtrafiken/Trafiklab (CC0), National Transport Authority (CC BY 4.0), DELFI e.V. provided by gtfs.de (CC BY 4.0), France: transport.data.gouv.fr (ODbL 1.0).\n'
    'Contains public sector information licensed under the Open Government Licence v3.0. Data modified.\n'
    'Contains information from Réseaux urbains et interurbains d’Île-de-France Mobilités (IDFM) and from Réseau urbain TCL,\n'
    'currently made available under the terms of the “Mobility Data Licence”.\n'
    'Denmark: because of works the railway announces about 15 minutes more until 31 January 2027.', fontsize=7.8, color=soft, linespacing=1.35, va='bottom')
g.savefig(sys.argv[-1], dpi=160, facecolor=paper)
