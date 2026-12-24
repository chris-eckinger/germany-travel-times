"""Trains that a timetable cuts in two at a station become one trip again, in the finished files of all countries, by one rule for all.

python3 -I join_trains.py <country-data> <output folder> [<country> ...]        writes nothing into <country-data>

Two trips of one company are one train when the second starts 0 to 15 minutes after the first ends there, does not go back, and one of these holds:
 1. both carry the same train number (not Great Britain, where numbers repeat), and it does not stand for other vehicles at the same time, as with replacement buses
    around Linares in Spain, unless one of those is this train from end to end. In Denmark the operator's timetable confirms this rule: at Varde and Herning it
    marks as "same train" the trains whose halves share a number, and as "change" those that do not;
 2. an official source names them: one-train.json by line, company and station (wait up to 5 minutes), or a list of pairs of train numbers with their days (Czechia).
Fitting times alone are never enough: at Winschoten, Tønder, Utrecht and Berlin-Mahlsdorf the times fit as well, and passengers do have to change.

Output: <output>/<country>/built with service-day-<kind>.bin and trip-facts-<kind>.tsv.gz of the countries that change (the rest of built is copied), and the links of these
countries with the new trip numbers. A pair of which a link replaces one half stays as it is and is named. Groups name trips too: package_all.sh makes them again.
"""
import collections, glob, gzip, json, os, re, shutil, sys
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, "..", ".."); sys.path.insert(0, os.environ.get("PREP", root + "/prep"))
import numpy as np
from built_trips import Built, KINDS, RAIL
from container import content_hash, read_container, write_container
LONGEST, LONGEST_BY_LINE = 900, 300
RULES = json.load(open(here + "/one-train.json", encoding="utf-8"))


def trains(built, kind):
    day = built.days[kind][1]; begins, _, arrives = built.times(kind); hops = day["trip_hops"].astype(np.int64); found = {}
    for trip, fact in enumerate(built.facts[kind]):
        _, line, number, company, basic, _ = fact.split("\t")
        if int(basic) == RAIL:
            a, b = begins[trip], begins[trip] + hops[trip]
            found[trip] = dict(line=line, number=number, company=company, stops=[int(day["trip_first_station"][trip]), *day["hop_arrival_station"][a:b].tolist()], leaves=int(day["trip_start_time"][trip]),
                               arrives=int(arrives[b - 1]), on=bool(day["hop_flags"][a] & 1), off=bool(day["hop_flags"][b - 1] & 2))
    return found


def pairs(country, built, kind, found):
    """{first trip: (second trip, seconds between, why)}; the shortest wait first, every trip once at each end."""
    letter = dict(zip(KINDS, "wfsu"))[kind]; numbers = {tuple(map(int, line.split()[:2])) for line in open(f"{here}/{RULES['by_numbers'][country]}") if letter in line.split()[2]} if country in RULES["by_numbers"] else set()
    lines = {(entry["line"], entry["company"], entry["station"]) for entry in RULES["by_line"].get(country, [])}
    last = lambda text: int(re.findall(r"\d+", text)[-1]) if re.search(r"\d", text) else None
    starts, fitting, same = collections.defaultdict(list), [], collections.defaultdict(list)
    for trip, train in found.items():
        starts[train["stops"][0]].append(trip); same[train["company"], train["number"]].append(trip)
    def several(trip, other):     # the number stands for other vehicles at the same time, and none of them is this very train from end to end
        one, two = found[trip], found[other]; beside = [found[third] for third in same[one["company"], one["number"]] if third not in (trip, other) and found[third]["leaves"] < two["arrives"] and found[third]["arrives"] > one["leaves"]]
        return beside and not any((train["stops"][0], train["leaves"], train["stops"][-1], train["arrives"]) == (one["stops"][0], one["leaves"], two["stops"][-1], two["arrives"]) for train in beside)
    for trip, one in found.items():
        for other in starts[one["stops"][-1]]:
            two = found[other]; wait = two["leaves"] - one["arrives"]
            if other == trip or not 0 <= wait <= LONGEST or not (one["off"] and two["on"]) or set(one["stops"][:-1]) & set(two["stops"][1:]):
                continue
            why = ("same number" if one["number"] and one["number"] == two["number"] and one["company"] == two["company"] and country not in RULES["not_by_same_number"] and not several(trip, other) else
                   "named by line" if wait <= LONGEST_BY_LINE and one["line"] == two["line"] and one["company"] == two["company"] and (one["line"], one["company"], built.names[one["stops"][-1]]) in lines else
                   "named by numbers" if (last(one["number"]), last(two["number"])) in numbers else None)
            if why: fitting.append((wait, trip, other, why))
    follows, taken = {}, set()
    for wait, trip, other, why in sorted(fitting):
        if trip not in follows and other not in taken: follows[trip] = (other, wait, why); taken.add(other)
    return follows


def join(day, follows, facts):
    """The streams of a day with every pair as one trip, and the new number of each old trip. A joined trip stands where its first part stood."""
    count = len(day["trip_hops"]); hops = day["trip_hops"].astype(np.int64); begins = np.r_[0, np.cumsum(hops)[:-1]]; seconds = {other for other, *_ in follows.values()}; chain = {}
    for trip in follows:
        if trip not in seconds:
            parts = [trip]
            while parts[-1] in follows: parts.append(follows[parts[-1]][0])
            chain[trip] = parts
    kept = [trip for trip in range(count) if trip not in seconds]; order = [part for trip in kept for part in chain.get(trip, [trip])]
    row = np.concatenate([np.arange(begins[part], begins[part] + hops[part]) for part in order]); out = {}
    place = np.empty(len(row), np.int64); place[row] = np.arange(len(row)); apart = {"mismatch_hop": "mismatch_station", "long_ride_hop": "long_ride_seconds", "long_dwell_hop": "long_dwell_seconds"}
    for name, values in day.items():
        if name in apart or name in apart.values(): continue
        if name.startswith("hop_"): out[name] = values[row].copy()
        elif name.startswith("trip_"): out[name] = values[kept].copy()
        else: raise SystemExit("a stream this program does not know: " + name)
    for hop, value in apart.items():
        if hop in day: at = place[day[hop].astype(np.int64)]; sort = np.argsort(at); out[hop], out[value] = at[sort].astype(day[hop].dtype), day[value][sort]
    new = np.full(count, -1); new[kept] = np.arange(len(kept))
    for trip, parts in chain.items():
        out["trip_hops"][new[trip]] = sum(hops[part] for part in parts)
        for one, other in zip(parts, parts[1:]):
            at = place[begins[other]]; assert day["hop_dwell"][begins[other]] == 0 and day["trip_mode"][one] == day["trip_mode"][other]
            out["hop_dwell"][at] = follows[one][1]; new[other] = new[trip]
        # The ticket counts per trip where hops have no mark of their own (Germany), so both halves must agree there.
        if "hop_deutschlandticket" not in day: assert len({int(day["trip_deutschlandticket"][part]) for part in parts}) == 1
        else: out["trip_deutschlandticket"][new[trip]] = min(int(day["trip_deutschlandticket"][part]) for part in parts)
    if "trip_source" in day: assert all(len({int(day["trip_source"][part]) for part in parts}) == 1 for parts in chain.values())
    return out, new, [facts[trip] for trip in kept], chain


def check(built, kind, follows, out, chain, new):
    """Every ride of before is there with the same stations, times and permissions; no joined trip runs back in time; no train twice."""
    before = built.days[kind][1]
    def rides(day):
        hops = day["trip_hops"].astype(np.int64); begins = np.r_[0, np.cumsum(hops)[:-1]]; ride, dwell = day["hop_ride"].astype(np.int64), day["hop_dwell"].astype(np.int64)
        for a, b, to in (("long_ride_hop", "long_ride_seconds", ride), ("long_dwell_hop", "long_dwell_seconds", dwell)):
            if a in day: to[day[a]] = day[b]
        run = np.cumsum(ride + dwell); arrives = run + np.repeat(day["trip_start_time"] - run[begins] + ride[begins] + dwell[begins], hops); origin = np.r_[0, day["hop_arrival_station"][:-1]].astype(np.int64); origin[begins] = day["trip_first_station"]
        if "mismatch_hop" in day: origin[day["mismatch_hop"]] = day["mismatch_station"]
        assert (dwell >= 0).all() and (ride >= 0).all()
        table = np.c_[origin, day["hop_arrival_station"], arrives - ride, arrives, day["hop_flags"], day.get("hop_deutschlandticket", np.zeros(len(ride), int))]; return table[np.lexsort(table.T)]
    assert np.array_equal(rides(before), rides(out)), "a ride changed"
    assert len(out["trip_hops"]) == len(before["trip_hops"]) - len(follows) and sum(map(len, chain.values())) - len(chain) == len(follows)


def held(source, country):
    """The trips of a country that a link replaces, drops or names as the same train as one next door, by kind of day."""
    blocked = {kind: set() for kind in KINDS}
    for folder in glob.glob(f"{source}/*/link-*"):
        second, first = folder.split("/")[-2], folder.split("/link-")[1]
        for kind in KINDS:
            link = read_container(f"{folder}/link-{kind}.bin")[1]
            for side, name in ((first, "replaced_first"), (second, "replaced_second")):
                if side == country: blocked[kind] |= set(link[name].tolist())
            if first == country: blocked[kind] |= set(link["uncovered_first_trip"].tolist())
            for one, other, *_ in json.load(open(f"{folder}/link-relations-{kind}.json"))["relations"]:
                if country in (first, second): blocked[kind].add(one if country == first else other)
    return blocked


def main(source, output, countries):
    renumbered = {}
    for country in countries:
        built, blocked = Built(f"{source}/{country}/built"), held(source, country)
        total = 0; folder = f"{output}/{country}/built"
        for kind in KINDS:
            found = trains(built, kind); follows = pairs(country, built, kind, found); at_border = {trip for trip, (other, *_) in follows.items() if trip in blocked[kind] or other in blocked[kind]}
            for trip in sorted(at_border): print(f"{country} {kind}: left, a link holds it: {found[trip]['line']} {found[trip]['number']} at {built.names[found[trip]['stops'][-1]]}"); del follows[trip]
            if not follows: continue
            groups = collections.Counter((why, found[trip]["company"], found[trip]["line"] + (" > " + found[other]["line"] if found[other]["line"] != found[trip]["line"] else ""), built.names[found[trip]["stops"][-1]]) for trip, (other, _, why) in follows.items())
            print(f"{country} {kind}: {len(follows)} joined"); print("".join(f"  {number:4d}  " + " | ".join(group) + "\n" for group, number in groups.most_common()), end="")
            out, new, facts, chain = join(built.days[kind][1], follows, built.facts[kind]); check(built, kind, follows, out, chain, new)
            if not total: shutil.copytree(f"{source}/{country}/built", folder)
            total += len(follows); renumbered[country, kind] = new; header = {name: value for name, value in built.days[kind][0].items() if name not in ("content", "compression")}
            header.update(trip_count=len(out["trip_hops"])); write_container(f"{folder}/service-day-{kind}.bin", "service-day", out, True, **header)
            with open(f"{folder}/trip-facts-{kind}.tsv.gz", "wb") as raw, gzip.GzipFile(fileobj=raw, mode="wb", filename="", mtime=0) as handle: handle.write("\n".join([built.heading, *facts, ""]).encode())
        if not total: print(f"{country}: nothing to join")
    changed = {country for country, _ in renumbered}
    for folder in sorted(glob.glob(f"{source}/*/link-*")):
        second, first = folder.split("/")[-2], folder.split("/link-")[1]
        if not {first, second} & changed: continue
        target = f"{output}/{second}/link-{first}"; shutil.copytree(folder, target); new_of = lambda country, kind: renumbered.get((country, kind))
        for kind in KINDS:
            header, link = read_container(f"{folder}/link-{kind}.bin"); link = dict(link); relations = json.load(open(f"{folder}/link-relations-{kind}.json"))
            for side, country, names in ((0, first, ["replaced_first", "uncovered_first_trip"]), (1, second, ["replaced_second"])):
                new = new_of(country, kind)
                if new is None: continue
                for name in names: link[name] = new[link[name]].astype(link[name].dtype)
                for list_name in ("relations", "across"):
                    for entry in relations.get(list_name, []): entry[side] = int(new[entry[side]])
                for train in relations["joined"]:
                    for part in train:
                        if part[0] == side: part[1] = int(new[part[1]])
            assert all((np.diff(link[name]) > 0).all() for name in ("replaced_first", "replaced_second"))
            write_container(f"{target}/link-{kind}.bin", "link", link, True, **{name: value for name, value in header.items() if name not in ("content", "compression")})
            json.dump(relations, open(f"{target}/link-relations-{kind}.json", "w"), separators=(",", ":"))
        built_for = json.load(open(f"{folder}/built-for.json"))
        for country in {first, second} & changed:
            entry = built_for if "stations" in built_for and country == "germany" else built_for.get(country)
            if entry:
                for kind in KINDS:
                    fresh = content_hash(f"{output}/{country}/built/service-day-{kind}.bin"); entry["days"][kind] = f"data/service-day-{kind}.{fresh}.bin" if "/" in entry["days"][kind] else fresh
        json.dump(built_for, open(f"{target}/built-for.json", "w"), indent=1); print(f"link {first} - {second}: trip numbers and names written anew")


if __name__ == "__main__":
    source, output, *countries = sys.argv[1:]
    main(source.rstrip("/"), output.rstrip("/"), countries or sorted(name for name in os.listdir(source) if os.path.exists(f"{source}/{name}/built/stations.bin")))
