"""The repairs of repair_stops.py, done on a country's finished files, where the timetable file is not at hand or nothing else shall change.

  python3 -I prep/repair_built.py <built folder> <repairs.json> <output folder>

Reads and writes stations.bin, service-day-<kind>.bin and copies the rest; with raw files or hops wanted, run prep/unpack_built.py on the
output. Same repairs file, same rules, same order; "position" is not done here. Trips and stations keep their numbers: a station
that has lost its last call stays, with fewer served_days. Trips without a repair keep every byte of theirs.
"""
import gzip
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np

from container import read_container, write_container
from spread_times import share_out, spread_line

KINDS = ["weekday", "friday", "saturday", "sunday"]
STATION, ARRIVES, LEAVES, ON, OFF, TICKET = range(6)      # one call; TICKET belongs to the ride that ends here
built, repairs_file, output = sys.argv[1:4]
settings = json.load(open(repairs_file, encoding="utf-8"))
repairs, spread_entries = settings["repairs"], {(entry["line"], entry["operator"]): entry for entry in settings.get("spread", [])}
spread_lines = {(entry["line"], entry["operator"]): 0 for entry in settings.get("spread", [])}
assert not any("position" in repair for repair in repairs), "a moved station needs new walks: build the country again"
station_header, stations = read_container(f"{built}/stations.bin")
text, offsets = stations["names_utf8"].tobytes(), stations["name_offsets"].tolist()
north, east = stations["latitude_e7"] / 1e7 * 111.195, stations["longitude_e7"] / 1e7 * 111.195 * np.cos(np.radians(stations["latitude_e7"] / 1e7))
names = [text[start:end].decode() for start, end in zip(offsets[:-1], offsets[1:])]


def in_order(calls):
    return all(call[ARRIVES] <= call[LEAVES] for call in calls) and all(a[LEAVES] <= b[ARRIVES] for a, b in zip(calls, calls[1:]))


def found_in(calls, repair):
    """Positions of the repair's call, and whether the trip comes from "beside"."""
    beside, limit = repair.get("beside"), repair.get("within_seconds", 0)
    for index, call in enumerate(calls):
        if names[call[STATION]] != repair["stop"]:
            continue
        before = index > 0 and names[calls[index - 1][STATION]] == beside and call[ARRIVES] - calls[index - 1][LEAVES] <= limit
        after = index + 1 < len(calls) and names[calls[index + 1][STATION]] == beside and calls[index + 1][ARRIVES] - call[LEAVES] <= limit
        if beside is None or before or after:
            yield index, before


def repaired(calls, repair):
    """The trip after one repair; the same object if it does not concern it, None if there is no room for the new times."""
    found = list(found_in(calls, repair))
    if "leave_out" in repair:
        gone = {index for index, _ in found}
        if found and repair["leave_out"] != "this call":
            gone = {index for index, call in enumerate(calls) if names[call[STATION]] in repair["leave_out"]}
        if not gone:
            return calls
        kept = [[*call] for index, call in enumerate(calls) if index not in gone]
        for call, index in zip(kept, [index for index in range(len(calls)) if index not in gone]):
            back = index
            while back > 0 and back - 1 in gone:           # a ride over the stop left out is covered only if all its parts are
                back -= 1
                call[TICKET] = min(call[TICKET], calls[back][TICKET])
        assert len(kept) > 1, f"{repair['stop']}: a trip would have a single stop left"
        return kept
    found = [index for index, comes_from in found if comes_from]
    if not found:
        return calls
    changed = [[*call] for call in calls]
    if "spread_to" in repair:
        for index in found:
            last = next(later for later in range(index + 1, len(calls)) if names[calls[later][STATION]] == repair["spread_to"])
            assert all(call[ARRIVES] == call[LEAVES] for call in calls[index:last]), f"{repair['stop']}: a wait inside the stretch"
            places = [call[STATION] for call in calls[index - 1:last + 1]]
            kilometres = np.hypot(np.diff(north[places]), np.diff(east[places])).tolist()
            start = calls[index - 1][LEAVES]
            for call, seconds in zip(changed[index:last], share_out(calls[last][ARRIVES] - start, kilometres)):
                call[ARRIVES] = call[LEAVES] = start + seconds
    elif "arrival_plus" in repair:
        for index in found:
            changed[index][ARRIVES] += repair["arrival_plus"]
    elif "later_plus" in repair:
        for call in changed[found[0]:]:
            call[ARRIVES] += repair["later_plus"]
            call[LEAVES] += repair["later_plus"]
    else:
        for name, seconds in repair["calls"].items():
            places = found if name == repair["stop"] else [index for index, call in enumerate(calls) if names[call[STATION]] == name]
            assert places, f"{repair['stop']}: a trip has no call at {name}"
            for index in places:
                changed[index][ARRIVES] += seconds
                changed[index][LEAVES] += seconds
    return changed if in_order(changed) else None


os.makedirs(output, exist_ok=True)
for name in os.listdir(built):
    if not name.startswith(("service-day-", "stations.", "hops-", "trip-ids-")):
        shutil.copyfile(f"{built}/{name}", f"{output}/{name}")
done, no_room, served = [0] * len(repairs), [0] * len(repairs), np.zeros(len(names), dtype=np.uint8)
for bit, kind in enumerate(KINDS):
    header, day = read_container(f"{built}/service-day-{kind}.bin")
    assert header["trip_count"] == len(day["trip_hops"])
    hops_of = day["trip_hops"].astype(np.int64)
    starts = np.r_[0, np.cumsum(hops_of)[:-1]]
    ride, dwell = day["hop_ride"].astype(np.int64), day["hop_dwell"].astype(np.int64)
    ride[day["long_ride_hop"]], dwell[day["long_dwell_hop"]] = day["long_ride_seconds"], day["long_dwell_seconds"]
    ticket = day.get("hop_deutschlandticket", np.zeros(len(ride), dtype=np.uint8))
    arrival_station, flags = day["hop_arrival_station"].astype(np.int64), day["hop_flags"].astype(np.int64)
    odd = set(np.searchsorted(starts, day["mismatch_hop"], side="right") - 1)
    wanted = np.isin(np.array(names, dtype=object), [repair["stop"] for repair in repairs])
    trip_of = np.repeat(np.arange(len(hops_of)), hops_of)
    concerned = np.unique(np.r_[trip_of[wanted[arrival_station]], np.flatnonzero(wanted[day["trip_first_station"]])])
    with gzip.open(f"{built}/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8") as handle:
        line_of = [tuple(row.split("\t")[1:4:2]) for row in handle.read().rstrip("\n").split("\n")[1:]]
    concerned = np.union1d(concerned, [trip for trip, line in enumerate(line_of) if line in spread_lines])
    new = {}
    for trip in concerned.astype(np.int64).tolist():
        begin, end, now = starts[trip], starts[trip] + hops_of[trip], int(day["trip_start_time"][trip])
        calls = [[int(day["trip_first_station"][trip]), now, now, int(flags[begin] & 1), 0, 1]]
        for hop in range(begin, end):
            if hop > begin:
                now += int(dwell[hop])
                calls[-1][LEAVES], calls[-1][ON] = now, int(flags[hop] & 1)
            now += int(ride[hop])
            calls.append([int(arrival_station[hop]), now, now, 0, int(flags[hop] >> 1 & 1), int(ticket[hop])])
        before = calls
        for number, repair in enumerate(repairs):
            after = repaired(calls, repair)
            if after is None:
                no_room[number] += 1
            elif after is not calls:
                calls = after
                done[number] += 1
        if line_of[trip] in spread_lines:
            places = [call[STATION] for call in calls]
            kilometres = np.hypot(np.diff(north[places]), np.diff(east[places])).tolist()
            times = spread_line(spread_entries[line_of[trip]], [call[ARRIVES] for call in calls], [call[LEAVES] for call in calls], kilometres)
            if times:
                calls = [[call[STATION], arrive, leave, *call[ON:]] for call, arrive, leave in zip(calls, *times)]
                spread_lines[line_of[trip]] += 1
        if calls is not before:
            assert trip not in odd, "a trip with a gap between two stations cannot be repaired here"
            new[trip] = calls
    per_hop = {"hop_arrival_station": arrival_station, "ride": ride, "dwell": dwell, "hop_flags": flags, "hop_deutschlandticket": ticket.astype(np.int64)}
    pieces, position, first_station, start_time, new_hops = {name: [] for name in per_hop}, 0, day["trip_first_station"].copy(), day["trip_start_time"].copy(), hops_of.copy()
    shift = np.zeros(len(hops_of), dtype=np.int64)
    for trip in sorted(new):
        calls, begin = new[trip], starts[trip]
        pairs = list(zip(calls, calls[1:]))
        fresh = {"hop_arrival_station": [b[STATION] for _, b in pairs], "ride": [b[ARRIVES] - a[LEAVES] for a, b in pairs],
                 "dwell": [0] + [a[LEAVES] - a[ARRIVES] for a, _ in pairs[1:]], "hop_flags": [a[ON] + 2 * b[OFF] for a, b in pairs], "hop_deutschlandticket": [b[TICKET] for _, b in pairs]}
        for name in per_hop:
            pieces[name] += [per_hop[name][position:begin], np.array(fresh[name], dtype=np.int64)]
        position = begin + hops_of[trip]
        first_station[trip], start_time[trip], new_hops[trip] = calls[0][STATION], calls[0][LEAVES], len(pairs)
        shift[trip + 1:] += len(pairs) - hops_of[trip]
    whole = {name: np.concatenate([*pieces[name], per_hop[name][position:]]) for name in per_hop}
    mismatch = day["mismatch_hop"] + shift[np.searchsorted(starts, day["mismatch_hop"], side="right") - 1]
    long_ride, long_dwell = np.flatnonzero(whole["ride"] >= 65535), np.flatnonzero(whole["dwell"] >= 65535)
    changed = {"trip_first_station": first_station, "trip_start_time": start_time, "trip_hops": new_hops, "hop_arrival_station": whole["hop_arrival_station"],
               "hop_ride": np.minimum(whole["ride"], 65535), "hop_dwell": np.minimum(whole["dwell"], 65535), "hop_flags": whole["hop_flags"], "hop_deutschlandticket": whole["hop_deutschlandticket"],
               "mismatch_hop": mismatch, "long_ride_hop": long_ride, "long_ride_seconds": whole["ride"][long_ride], "long_dwell_hop": long_dwell, "long_dwell_seconds": whole["dwell"][long_dwell]}
    streams = {name: changed[name].astype(values.dtype) if name in changed else values for name, values in day.items()}
    counts = {name: value for name, value in header.items() if name not in ("content", "compression", "hop_count")}
    write_container(f"{output}/service-day-{kind}.bin", "service-day", streams, True, **counts, hop_count=len(whole["ride"]))
    for touched in (first_station, whole["hop_arrival_station"], day["mismatch_station"]):
        served[touched] |= 1 << bit
    print(f"{kind}: {len(new)} trips repaired, {len(ride) - len(whole['ride'])} calls left out")
lost = int((served != stations["served_days"]).sum())
stations = {name: served.astype(values.dtype) if name == "served_days" else values for name, values in stations.items()}
write_container(f"{output}/stations.bin", "stations", stations, True, **{name: value for name, value in station_header.items() if name not in ("content", "compression")})
print(f"stations served on fewer kinds of day: {lost}")
for repair, count, tight in zip(repairs, done, no_room):
    where = f"{repair['stop']}{' beside ' + repair['beside'] if repair.get('beside') else ''}"
    if tight:
        print(f"  {where}: {tight} trips have no room for these times and stay")
    print(f"  {where}: {count} trips" if count else f"  NOTHING FOUND for {where}: is the repair still needed?")
for (line, operator), count in spread_lines.items():
    print(f"  line {line} of {operator}: {count} trips spread" if count else f"  NOTHING FOUND for line {line} of {operator}: is it still needed?")
