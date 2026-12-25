"""Idea 62: python3 fringe_trips.py <checkout with country-data/> <country> [rows]: this file's trips across the Channel, with the clock (German) at the last stop on one side and the first on the other."""
import sys, os, numpy as np
R = sys.argv[1]; sys.path.insert(0, R + "/prep"); from container import read_container
p = f"{R}/country-data/{sys.argv[2]}/built/"; s, d = read_container(p + "stations.bin")[1], read_container(p + "service-day-weekday.bin")[1]
la, lo = s["latitude_e7"] / 1e7, s["longitude_e7"] / 1e7; o, raw = s["name_offsets"], s["names_utf8"].tobytes(); name = lambda k: raw[o[k]:o[k + 1]].decode()[:34]
gb = (la > 49.8) & (la < 60) & (lo < 1.45) & (lo > -8) & ~((la < 51.02) & (lo > 0.4)); n = d["trip_hops"].astype(int); first = np.concatenate([[0], np.cumsum(n)[:-1]]); g = gb[d["hop_arrival_station"]].astype(int); c = np.concatenate([[0], np.cumsum(g)]); inside = c[first + n] - c[first] + gb[d["trip_first_station"]]
T = np.flatnonzero((inside > 0) & (inside < n + 1)); print(sys.argv[2], ":", len(T), "trips cross,", int((inside == n + 1).sum()), "stay in Britain"); clock = lambda t: f"{t // 3600:02d}:{t % 3600 // 60:02d}"; W = {0: [], 1: []}; k = 0
for t in T:
    i = slice(first[t], first[t] + n[t]); st = np.concatenate([[d["trip_first_station"][t]], d["hop_arrival_station"][i]]); ride, dwell = d["hop_ride"][i].astype(int), d["hop_dwell"][i].astype(int)
    leave = d["trip_start_time"][t] + np.concatenate([[0], np.cumsum(ride + dwell)]); arrive = leave - np.concatenate([[0], dwell]); x = np.flatnonzero(gb[st][1:] != gb[st][:-1])
    for j in x:
        km = np.hypot((la[st[j]] - la[st[j + 1]]) * 111.2, (lo[st[j]] - lo[st[j + 1]]) * 70); W[int(gb[st[j + 1]])].append(((arrive[j + 1] - leave[j]) / 60, km))
        if k < int(sys.argv[3] if len(sys.argv) > 3 else 12): k += 1; print(f"  {name(st[j]):34} {clock(leave[j])} -> {name(st[j + 1]):34} {clock(arrive[j + 1])}  {(arrive[j + 1] - leave[j]) // 60} min, {km:.0f} km")
for w, t in ((1, "to Britain"), (0, "from Britain")):
    if W[w]: a = np.array(W[w]); print(f"  {t}: {len(a)} crossings, middle {np.median(a[:, 0]):.0f} min for {np.median(a[:, 1]):.0f} km")
