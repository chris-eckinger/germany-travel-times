"""After a timetable update: how many trips are still exactly the same, and how small could the difference be?

  python3 same_trips.py <folder with old state> <folder with new state> <country> [...]
Each folder holds <country>/service-day-weekday.bin and <country>/stations.bin and prep/container.py of its state.
A trip is the same if every stop lies at the same position and every time is the same. Station and trip numbers do not count.
The estimate of the difference: the new trips in the order of the file, streams as they are, packed with xz, plus one bit run for "still there".
"""
import hashlib, importlib.util, lzma, sys
import numpy as np
old, new, countries = sys.argv[1], sys.argv[2], sys.argv[3:]
def reader(folder):
    spec = importlib.util.spec_from_file_location("container_" + str(abs(hash(folder))), folder + "/prep/container.py"); module = importlib.util.module_from_spec(spec); spec.loader.exec_module(module); return module.read_container
def load(folder, country):
    read = reader(folder); head, stations = read(f"{folder}/{country}/stations.bin"); info, day = read(f"{folder}/{country}/service-day-weekday.bin")
    place = np.stack([stations["latitude_e7"], stations["longitude_e7"]], 1).astype("<i4")
    hops = day["trip_hops"].astype(np.int64); start = np.r_[0, np.cumsum(hops)]
    parts = np.concatenate([place[day["hop_arrival_station"]], day["hop_ride"].astype("<i4")[:, None], day["hop_dwell"].astype("<i4")[:, None]], 1); parts[start[:-1], 3] = 0
    first, times, mode = place[day["trip_first_station"]], day["trip_start_time"].astype("<i4"), day["trip_mode"] if "trip_mode" in day else np.zeros(len(hops), "u1")
    keys = [hashlib.blake2b(first[t].tobytes() + times[t].tobytes() + parts[start[t]:start[t + 1]].tobytes(), digest_size=8).digest() for t in range(len(hops))]
    return info, day, start, keys, place
pack = lambda array: len(lzma.compress(np.ascontiguousarray(array).tobytes(), preset=6))
print("country\ttrips\tsame trips %\trides in same trips %\tsame stops %\tall trips xz kB\tnew trips xz kB\tdates old / new")
for country in countries:
    a, b = load(old, country), load(new, country); left = {}
    for key in a[3]: left[key] = left.get(key, 0) + 1
    same = np.zeros(len(b[3]), bool)
    for t, key in enumerate(b[3]):
        if left.get(key, 0): left[key] -= 1; same[t] = True
    day, start = b[1], b[2]; hops = np.diff(start); of = np.repeat(same, hops)
    sizes = []
    for chosen in (np.ones(len(same), bool), ~same):
        rides = np.repeat(chosen, hops); sizes.append(sum(pack(day[n][rides if n.startswith("hop") else chosen]) for n in ("trip_first_station", "trip_start_time", "trip_hops", "hop_arrival_station", "hop_ride", "hop_dwell")))
    sizes[1] += pack(np.packbits(same))
    stops = {p.tobytes() for p in a[4]}; kept = np.mean([p.tobytes() in stops for p in b[4]])
    dates = [{k: v for k, v in x[0].items() if "date" in k and v} for x in (a, b)]
    print(country, len(same), f"{100 * same.mean():.1f}", f"{100 * of.mean():.1f}", f"{100 * kept:.1f}", sizes[0] // 1000, sizes[1] // 1000, dates, sep="\t", flush=True)
