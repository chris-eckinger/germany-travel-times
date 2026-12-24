"""Takes single trains out of a finished day of one country, in place: python3 -I drop_trips.py <country-data> <country> <kind of day> <train number> ...

For trains a national file gives on a day on which the railway does not run them. Every other trip stays as it is; the links of the country get the new trip numbers.
Stops if a number is not there exactly once, or if a link holds the train. Afterwards checks/links_fit.py; groups are made again by package_all.sh. PREP=<folder> as for join_trains.py.
"""
import glob, gzip, json, os, sys
here = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, here + "/../cut-trains"); sys.path.insert(0, os.environ.get("PREP", here + "/../../prep"))
import numpy as np
from built_trips import Built
from container import content_hash, read_container, write_container
from join_trains import held, trains
source, country, kind, *numbers = sys.argv[1:]
folder = f"{source}/{country}/built"; built = Built(folder); header, day = built.days[kind]; day = dict(day); found = trains(built, kind); gone = []
for number in numbers:
    hits = [trip for trip, train in found.items() if train["number"] == number]; assert len(hits) == 1, f"{number}: {len(hits)} trains"; gone += hits
blocked = held(source, country)[kind]; assert not blocked & set(gone), "a link holds one of them"
hops = day["trip_hops"].astype(np.int64); keep = np.ones(len(hops), bool); keep[gone] = False; ride = np.repeat(keep, hops); place = np.cumsum(ride) - 1; new = np.where(keep, np.cumsum(keep) - 1, -1)
apart = {"mismatch_hop": "mismatch_station", "long_ride_hop": "long_ride_seconds", "long_dwell_hop": "long_dwell_seconds"}; out = {}
for name, values in day.items():
    if name in apart.values(): continue
    if name in apart: stay = ride[values.astype(np.int64)]; out[name] = place[values.astype(np.int64)[stay]].astype(values.dtype); out[apart[name]] = day[apart[name]][stay]
    elif name.startswith("hop_"): out[name] = values[ride]
    elif name.startswith("trip_"): out[name] = values[keep]
    else: raise SystemExit("a stream this program does not know: " + name)
facts = [fact for fact, stay in zip(built.facts[kind], keep) if stay]
says = {name: value for name, value in header.items() if name not in ("content", "compression")}; says.update({name: value for name, value in (("trip_count", int(keep.sum())), ("hop_count", int(ride.sum()))) if name in header})
before = [tuple(train.items()) for trip, train in found.items() if keep[trip]]
write_container(f"{folder}/service-day-{kind}.bin", header["content"], out, True, **says)
with open(f"{folder}/trip-facts-{kind}.tsv.gz", "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", filename="", mtime=0) as handle: handle.write("\n".join([built.heading, *facts, ""]).encode())
after = [tuple(train.items()) for train in trains(Built(folder), kind).values()]; assert before == after, "a train that stays has changed"
fresh = content_hash(f"{folder}/service-day-{kind}.bin")
for link_folder in sorted(glob.glob(f"{source}/{country}/link-*") + glob.glob(f"{source}/*/link-{country}")):
    second, first = link_folder.split("/")[-2], link_folder.split("/link-")[1]; side = 0 if first == country else 1
    head, link = read_container(f"{link_folder}/link-{kind}.bin"); link = dict(link); relations = json.load(open(f"{link_folder}/link-relations-{kind}.json"))
    for name in (["replaced_first", "uncovered_first_trip"] if side == 0 else ["replaced_second"]): link[name] = new[link[name]].astype(link[name].dtype)
    for title in ("relations", "across"):
        for entry in relations.get(title, []): entry[side] = int(new[entry[side]]); assert entry[side] >= 0
    for train in relations["joined"]:
        for part in train:
            if part[0] == side: part[1] = int(new[part[1]]); assert part[1] >= 0
    write_container(f"{link_folder}/link-{kind}.bin", "link", link, True, **{name: value for name, value in head.items() if name not in ("content", "compression")})
    json.dump(relations, open(f"{link_folder}/link-relations-{kind}.json", "w"), separators=(",", ":"))
    path = f"{link_folder}/built-for.json"; says = json.load(open(path)); entry = says if "stations" in says and country == "germany" else says.get(country)
    if entry: entry["days"][kind] = f"data/service-day-{kind}.{fresh}.bin" if "/" in entry["days"][kind] else fresh; json.dump(says, open(path, "w"), indent=1)
    print(f"link {first} - {second}: trip numbers written anew")
print(f"{country}, {kind}: {len(gone)} trains out, {int(keep.sum()):,} trips stay")
