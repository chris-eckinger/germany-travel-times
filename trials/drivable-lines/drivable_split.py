"""Lines on demand get times that can be driven, and a list of villages that would take more than 90 minutes is split, on a country's finished days.

python3 -I drivable_split.py <country> <country>-drivable.json <built folder>          (changes the folder; run it on a copy, then checks/links_fit.py)

Takes the place of prep/drivable_lines.py, whose lists, choice of trips and speed (40 km/h in straight lines, never earlier than written) it keeps. The splitting is that of
prep/wrong_places.py, rule 4: between the minutes of the timetable, the part before still drives to the first stop of the next, so every stop keeps a departure and an arrival.
The first part keeps the number of the trip, further parts stand at the end of the day. So all numbers in links stay valid.
PREP=<folder> takes the modules from another checkout.
"""
import collections, glob, gzip, json, os, sys
sys.path.insert(0, os.environ.get("PREP", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "prep")))
import numpy as np
import wrong_places
from container import content_hash, read_container, write_container
wrong_places.crowded = lambda places, visits: False            # these lines are known to be on demand or impossible: no trying to save their minutes
STATION, ARRIVES, LEAVES, PIECE, MAY, KINDS = wrong_places.STATION, wrong_places.ARRIVES, wrong_places.LEAVES, wrong_places.PIECE, wrong_places.MAY, ("weekday", "friday", "saturday", "sunday")


def links_of(country, built):
    """[(folder, side of this country, its entry in built-for.json)] of the links beside this built folder."""
    found = []
    for path in sorted(glob.glob(f"{built}/../../*/link-*/built-for.json")):
        folder = os.path.dirname(path); first, second = os.path.basename(folder)[5:], os.path.basename(os.path.dirname(folder))
        if country in (first, second): found.append((folder, "first" if country == first else "second"))
    return found


def entry(text, country):
    """The part of built-for.json with this country's days; None in the older form for a country that is not Germany: it names Germany's only."""
    return text if "stations" in text and country == "germany" else text.get(country)


def main(country, settings_path, built):
    settings, record_path = json.load(open(settings_path, encoding="utf-8")), f"{built}/drivable-lines.json"
    record = json.load(open(record_path)) if os.path.exists(record_path) else {}
    stations = read_container(f"{built}/stations.bin")[1]; latitude, longitude = (stations["latitude_e7"] / 1e7).tolist(), (stations["longitude_e7"] / 1e7).tolist()
    places = wrong_places.Places({number: ("", y, x) for number, (y, x) in enumerate(zip(latitude, longitude))})
    for kind in KINDS:
        path = f"{built}/service-day-{kind}.bin"; before = content_hash(path); header, day = read_container(path); assert not len(day["mismatch_hop"])
        rows = gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8").read().rstrip("\n").split("\n"); heading, facts = rows[0], rows[1:]
        hops = day["trip_hops"].astype(np.int64); begins = np.r_[0, np.cumsum(hops)]; assert len(facts) == len(hops)
        long_hops = set(day["long_ride_hop"].tolist()) | set(day["long_dwell_hop"].tolist()); extra = [name for name in day if name.startswith("hop_") and name not in ("hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags")]
        new, more, count = {}, [], collections.Counter()                  # {trip: [parts]}
        for trip, fact in enumerate(facts):
            cells = fact.split("\t"); line = f"{cells[1]}/{cells[3]}"
            if line not in settings["spread"] and line not in settings["whole"]: continue
            a, b = int(begins[trip]), int(begins[trip + 1]); assert not long_hops & set(range(a, b)); start = int(day["trip_start_time"][trip]); clock = start
            stops, visits, may = [int(day["trip_first_station"][trip]), *day["hop_arrival_station"][a:b].tolist()], [[0, 0, start, start, "", 0]], {}
            for hop in range(a, b):
                leave = clock + int(day["hop_dwell"][hop]); visits[-1][LEAVES] = leave; clock = leave + int(day["hop_ride"][hop]); visits.append([hop - a + 1, 0, clock, clock, "", 0])
            for visit, stop in zip(visits, stops): visit[STATION] = stop
            flags = day["hop_flags"][a:b].tolist(); may = {number: (number < b - a and bool(flags[number] & 1), number > 0 and bool(flags[number - 1] & 2)) for number in range(b - a + 1)}
            way = sum(places.distance(p, q) for p, q in zip(stops, stops[1:]))
            if not (any(visit[ARRIVES] % 60 for visit in visits) if line in settings["spread"] else way * 3600 > (clock - start) * wrong_places.LISTED_KMH): continue
            result, _ = wrong_places.drive_through(places, visits, may); assert result
            old = {visit[0]: visit[ARRIVES] for visit in visits}
            if max(visit[ARRIVES] - old[visit[0]] for visit in result) <= 60 and not any(visit[PIECE] for visit in result): continue        # drivable already
            assert all(visit[ARRIVES] >= old[visit[0]] for visit in result), "earlier than written"
            lost = {number for number, able in may.items() if any(able)} - {visit[0] for visit in result}; count["calls lost"] += len(lost)
            pieces = collections.defaultdict(list)
            for visit in result: pieces[visit[PIECE]].append(visit)
            assert all(len({day[name][hop].item() for hop in range(a, b)}) == 1 for name in extra) or len(pieces) == 1, "a mark that differs inside a split trip"
            new[trip] = [pieces[number] for number in sorted(pieces)]; count["trips changed"] += 1; count["split"] += len(pieces) > 1; count["parts"] += len(pieces) if len(pieces) > 1 else 0
            count["longest, minutes"] = max(count["longest, minutes"], *((piece[-1][ARRIVES] - piece[0][LEAVES]) // 60 for piece in new[trip]))
            count["over 90 minutes"] += sum(piece[-1][ARRIVES] - piece[0][LEAVES] > 5400 for piece in new[trip])
        for folder, side in links_of(country, built):
            own = entry(json.load(open(f"{folder}/built-for.json")), country); assert not own or before in own["days"][kind], f"{folder} was made for other days"
            link = read_container(f"{folder}/link-{kind}.bin")[1]
            for name in (f"replaced_{side}", f"uncovered_{side}_trip"):
                assert not set(link.get(name, np.empty(0, int)).tolist()) & set(new), f"{folder} {kind}: {name} holds a trip of these lines, nothing written"
        def streams(trip, piece):                                       # one part as hop values
            a = int(begins[trip]); flags = day["hop_flags"][a:int(begins[trip + 1])].tolist(); allowed = lambda visit, side: (visit[MAY][side] if len(visit) > MAY else bool(flags[visit[0]] & 1) if side == 0 and visit[0] < len(flags) else side == 1 and visit[0] > 0 and bool(flags[visit[0] - 1] & 2))
            for p, q in zip(piece, piece[1:]):
                yield q[STATION], q[ARRIVES] - p[LEAVES], (p[LEAVES] - p[ARRIVES]) if p is not piece[0] else 0, allowed(p, 0) | allowed(q, 1) << 1
        order = [(trip, piece) for trip, piece in ((trip, new[trip][0]) if trip in new else (trip, None) for trip in range(len(hops)))] + [(trip, piece) for trip, pieces in new.items() for piece in pieces[1:]]
        columns = {name: [] for name in ("hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags", *extra)}; out = dict(day); lengths, run = [], None
        shift, at = {}, 0
        def flush():
            nonlocal run
            if run:
                for name in columns: columns[name].append(day[name][run[0]:run[1]])
            run = None
        for trip, piece in order:
            a, b = int(begins[trip]), int(begins[trip + 1])
            if piece is None:
                if long_hops: shift[a] = at - a
                run = (run[0], b) if run else (a, b); lengths.append(b - a); at += b - a; continue
            flush(); values = list(zip(*streams(trip, piece)))
            for name, value in zip(("hop_arrival_station", "hop_ride", "hop_dwell", "hop_flags"), values): columns[name].append(np.array(value, dtype=day[name].dtype)); assert columns[name][-1].tolist() == list(value) and max(value) < 65535 or name == "hop_arrival_station"
            for name in extra: columns[name].append(day[name][a:a + len(piece) - 1])
            lengths.append(len(piece) - 1); at += len(piece) - 1
        flush()
        for name in columns: out[name] = np.concatenate(columns[name])
        for name in ("long_ride_hop", "long_dwell_hop"):
            if len(day[name]): out[name] = np.array([hop + shift[int(begins[np.searchsorted(begins, hop, side="right") - 1])] for hop in day[name].tolist()], dtype=day[name].dtype)
        trips = np.array([trip for trip, _ in order])
        for name in day:
            if name.startswith("trip_"): out[name] = day[name][trips].copy()
        out["trip_hops"] = np.array(lengths, dtype=day["trip_hops"].dtype)
        for number, (trip, piece) in enumerate(order):
            if piece is not None: out["trip_first_station"][number], out["trip_start_time"][number] = piece[0][STATION], piece[0][LEAVES]
        assert len(out["hop_ride"]) == sum(lengths) == len(out["hop_flags"])
        # every trip that was not named is as before
        same = np.ones(len(hops), bool); same[list(new)] = False; fresh = np.r_[0, np.cumsum(np.array(lengths))]; mask_old, mask_new = np.repeat(same, hops), np.repeat(np.r_[same, np.zeros(len(order) - len(hops), bool)], lengths)
        assert all(np.array_equal(day[name][mask_old], out[name][mask_new]) for name in columns) and all(np.array_equal(day[name][same], out[name][:len(hops)][same]) for name in day if name.startswith("trip_"))
        write_container(path, "service-day", out, bool(header["compression"]), **{**{name: value for name, value in header.items() if name not in ("content", "compression")}, "trip_count": len(lengths), "hop_count": sum(lengths)})
        names = collections.Counter(); lines = []
        for number, (trip, _) in enumerate(order):
            names[trip] += 1; cells = facts[trip].split("\t"); lines.append("\t".join([cells[0] + (f"#{names[trip]}" if names[trip] > 1 else ""), *cells[1:]]))
        with open(f"{built}/trip-facts-{kind}.tsv.gz", "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", filename="", mtime=0) as handle: handle.write("\n".join([heading, *lines, ""]).encode())
        record[kind] = {"before": before, "after": content_hash(path), "trips": len(new)}
        for folder, _ in links_of(country, built):
            text = json.load(open(f"{folder}/built-for.json")); own = entry(text, country)
            if not own: continue
            own["days"][kind] = own["days"][kind].replace(before, record[kind]["after"])
            with open(f"{folder}/built-for.json", "w") as handle: json.dump(text, handle, indent=1)
        print(country, kind, dict(count))
    json.dump(record, open(record_path, "w"), indent=1)
    return record


if __name__ == "__main__":
    main(*sys.argv[1:])
