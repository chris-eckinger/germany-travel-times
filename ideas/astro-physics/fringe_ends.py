"""Idea 62: python3 fringe_ends.py <checkout with country-data/>: Britain's coaches with a stop on the Continent: how many each way, when, and their first and last stop on the German clock."""
import sys, collections, numpy as np
R = sys.argv[1]; sys.path.insert(0, R + "/prep"); from container import read_container
p = R + "/country-data/great-britain/built/"; s = read_container(p + "stations.bin")[1]; la, lo = s["latitude_e7"] / 1e7, s["longitude_e7"] / 1e7; o, raw = s["name_offsets"], s["names_utf8"].tobytes(); name = lambda k: raw[o[k]:o[k + 1]].decode()[:30]
cont = (la < 54.5) & (lo > 1.5) & ((la < 51.1) | (lo > 2.6)); clock = lambda t: f"{t // 3600:02d}:{t % 3600 // 60:02d}"
for day in ("weekday", "friday", "saturday", "sunday"):
    d = read_container(p + f"service-day-{day}.bin")[1]; n = d["trip_hops"].astype(int); first = np.concatenate([[0], np.cumsum(n)[:-1]]); start = d["trip_first_station"]; end = d["hop_arrival_station"][first + n - 1]; rows = [[], []]
    for t in np.flatnonzero((cont[start] != cont[end]) & (d["trip_mode"] != 2) & (n > 1)):
        i = slice(first[t], first[t] + n[t]); a = int(d["trip_start_time"][t]); rows[int(cont[start[t]])].append((a, a + int(d["hop_ride"][i].sum()) + int(d["hop_dwell"][i][:-1].sum()), name(start[t]), name(end[t])))
    print(day, "from Britain", len(rows[0]), "| to Britain", len(rows[1]), "| last stops in Britain (British clock) by hour:", sorted(collections.Counter((r[1] // 3600 - 1) % 24 for r in rows[1]).items()))
    if day == "weekday":
        for r in sorted(rows[1])[:40]: print("   ", r[2], clock(r[0]), "->", r[3], clock(r[1]))
