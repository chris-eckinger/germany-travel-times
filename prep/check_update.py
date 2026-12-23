"""Does a new timetable lose anything against the published one? Run before publishing; prints at most one screen.

    python3 prep/check_update.py OLD NEW [country ...]

OLD and NEW: a branch or commit, "." for the files in this folder, or any other folder with COUNTRY.stations.bin and COUNTRY.KIND.bin.
OLD is read as the page loads it (docs/manifest.json, docs/countries.json), NEW from country-data/COUNTRY/built.
Ends with 1 if something should be looked at, with 0 if not. Needs numpy.

1. By area: squares of 25 km, by part of the day, buses and trains apart. The same stop within 300 m in the same minute counts once.
2. By cause: a stop call is gone if nothing of its sort runs within about 300 m around that time any more. What do the trips that lost most of
   theirs have in common that the others do not? One trait with most of the losses points to one cause, probably in our own programs.
3. By date: does a weekday take trips from a Saturday or Sunday, or the other way round?"""
import datetime, json, os, subprocess, sys, tempfile
from multiprocessing import Pool
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.path.insert(0, HERE)
from container import read_container
KINDS = ("weekday", "friday", "saturday", "sunday")
SQUARE_CALLS, SQUARE_LOSS, STATION_CALLS, STATION_LOSS = 250, .25, 20, .5     # an area or a train station is named from this size and loss on
CAUSE_TRIPS, CAUSE_TIMES, CAUSE_SHARE = 20, 10, .4                            # a trait is named: so many lost trips, so much more often, this share of the losses
PARTS = ("before 9", "9 to 16", "after 16")


def source(where, path):
    if where == ".":
        try: return open(os.path.join(ROOT, path), "rb").read()
        except FileNotFoundError: return None
    done = subprocess.run(["git", "-C", ROOT, "show", f"{where}:{path}"], capture_output=True)
    return None if done.returncode else done.stdout


def published(where):
    """The files the page loads: country -> kind or "stations" -> path."""
    main, rest = json.loads(source(where, "docs/manifest.json")), json.loads(source(where, "docs/countries.json"))["countries"]
    return {name: {"stations": "docs/" + entry["stations"]["file"]["file"], **{kind: "docs/" + entry["days"][kind]["file"]["file"] for kind in KINDS}}
            for name, entry in {"germany": main, **rest}.items() if entry.get("days")}


def load(folder, where, paths, country, kind):
    """All stop calls where one can get off, and plain traits of every trip. None if a file is missing."""
    files = []
    for part in ("stations", kind):
        file = os.path.join(where, f"{country}.{part}.bin")
        if where == "." or not os.path.isdir(where):
            data = source(where, paths[part]) if paths else None
            if data is None: return None
            file = os.path.join(folder, f"{os.getpid()}.{part}.bin"); open(file, "wb").write(data)
        elif not os.path.exists(file): return None
        files.append(read_container(file))
    (_, s), (head, d) = files; hops = d["trip_hops"].astype(np.int64); at = np.r_[0, np.cumsum(hops)]; first, last = at[:-1], at[1:] - 1; station = d["hop_arrival_station"].astype(np.int64)
    ride, dwell = d["hop_ride"].astype(np.int64), d["hop_dwell"].astype(np.int64)
    ride[d["long_ride_hop"]] = d["long_ride_seconds"]; dwell[d["long_dwell_hop"]] = d["long_dwell_seconds"]; dwell[first] = 0
    end = np.cumsum(ride + dwell); start = d["trip_start_time"].astype(np.int64); time = end - np.repeat((end - ride - dwell)[first] - start, hops)
    own, off = np.repeat(np.arange(len(hops)), hops), (d["hop_flags"] & 2) > 0; la, lo = s["latitude_e7"] / 1e7, s["longitude_e7"] / 1e7
    same = np.bincount(own, ride == 0, len(hops)); longest = np.zeros(len(hops)); np.maximum.at(longest, own, ride + dwell)
    span = np.hypot((la[station[last]] - la[station[first]]) * 111.2, (lo[station[last]] - lo[station[first]]) * 70)
    traits = {f"kind of vehicle {mode}": d["trip_mode"] == mode for mode in np.unique(d["trip_mode"])}
    traits.update({"30 or more stops": hops >= 30, "2 stops": hops <= 1, "half the stops in the same minute as the one before": same >= .5 * hops,
        "5 or more stops in the same minute as the one before": same >= 5, "20 or more stops in the same minute as the one before": same >= 20, "one ride over 90 minutes": longest >= 5400,
        "longer than 4 hours": time[last] - start >= 14400, "start before 5": start < 18000, "start after 22": start >= 79200, "end where they start": span < 1, "over 200 km": span > 200,
        "stops where one cannot get off": np.bincount(own, ~off, len(hops)) > 0})
    offsets, names = s["name_offsets"], s["names_utf8"].tobytes()
    return dict(dates=[head[w] for w in ("service_date", "fill_date", "train_date") if head[w]], la=la, lo=lo, station=station[off], time=time[off], own=own[off], train=(d["trip_mode"] > 0)[own][off], trips=len(hops), traits=traits, name=lambda i: names[offsets[i]:offsets[i + 1]].decode())


def once(D):
    a, o = D["la"][D["station"]], D["lo"][D["station"]]
    key = np.round(a * 370).astype(np.int64) * 10**12 + np.round((o + 40) * 230).astype(np.int64) * 10**6 + D["time"] // 60 * 2 + D["train"]
    return np.unique(key, return_index=True)[1]


def by_area(a, b, kept):
    """(calls lost, calls before, calls now, share of the calls before with nothing left around that time, words) for squares and for train stations"""
    i, j = once(a), once(b); found = []
    def squares(D, i):
        y, o = D["la"][D["station"][i]], D["lo"][D["station"][i]]; row = np.floor(y * 111.2 / 25).astype(np.int64); hour = D["time"][i] / 3600
        return row * 1000 + np.floor((o + 40) * 111.2 * np.cos(np.radians((row + .5) * 25 / 111.2)) / 25).astype(np.int64), D["train"][i] * 3 + np.where(hour < 9, 0, np.where(hour < 16, 1, 2))
    (sa, pa), (sb, pb) = squares(a, i), squares(b, j); u = np.unique(np.r_[sa, sb]); A, B = np.zeros((len(u), 6)), np.zeros((len(u), 6))
    np.add.at(A, (np.searchsorted(u, sa), pa), 1); np.add.at(B, (np.searchsorted(u, sb), pb), 1); calls = np.bincount(a["station"][i], minlength=len(a["la"]))
    for z in np.flatnonzero(((A >= SQUARE_CALLS) & (B < (1 - SQUARE_LOSS) * A)).any(1)):
        near = (np.abs(u // 1000 - u[z] // 1000) <= 1) & (np.abs(u % 1000 - u[z] % 1000) <= 1)          # not a stop that only moved to the next square
        parts = [p for p in range(6) if A[z, p] >= SQUARE_CALLS and B[z, p] < (1 - SQUARE_LOSS) * A[z, p] and A[near, p].sum() - B[near, p].sum() > .5 * (A[z, p] - B[z, p])]
        if not parts: continue
        y, x = divmod(int(u[z]), 1000); la = (y + .5) * 25 / 111.2; lo = (x + .5) * 25 / (111.2 * np.cos(np.radians(la))) - 40
        here = int(np.argmax(calls * (np.hypot((a["la"] - la) * 111.2, (a["lo"] - lo) * 111.2 * np.cos(np.radians(la))) < 14)))
        x, y = int(A[z, parts].sum()), int(B[z, parts].sum()); mine = (sa == u[z]) & np.isin(pa, parts); found.append((x - y, x, y, 1 - kept[i][mine].mean(), f"around {a['name'](here)}", "/".join(sorted({"trains" if p > 2 else "buses" for p in parts})) + " " + ", ".join(sorted({PARTS[p % 3] for p in parts}, key=PARTS.index))))
    ua, ub = np.bincount(a["station"][i], 1. * a["train"][i], len(a["la"])), np.bincount(b["station"][j], 1. * b["train"][j], len(b["la"])); ia, ib = np.flatnonzero(ua), np.flatnonzero(ub); done = []
    for z in ia[ua[ia] >= STATION_CALLS][np.argsort(-ua[ia[ua[ia] >= STATION_CALLS]])]:
        close = lambda D, l: l[np.hypot((D["la"][l] - a["la"][z]) * 111.2, (D["lo"][l] - a["lo"][z]) * 111.2 * np.cos(np.radians(a["la"][z]))) < 1]
        x, y = int(ua[close(a, ia)].sum()), int(ub[close(b, ib)].sum())
        if y <= (1 - STATION_LOSS) * x and not any(np.hypot((a["la"][z] - a["la"][w]) * 111.2, (a["lo"][z] - a["lo"][w]) * 70) < 1 for w in done): mine = np.isin(a["station"], close(a, ia)) & a["train"]; done.append(z); found.append((x - y, x, y, 1 - kept[mine].mean(), f"station {a['name'](int(z))}", "trains all day"))
    return found


def still_served(a, b):
    """For every stop call of a: does anything of its sort still run within about 300 m, half an hour to an hour around it?"""
    def places(D): return np.floor(D["la"] * 370).astype(np.int64)[D["station"]], np.floor((D["lo"] + 40) * 230).astype(np.int64)[D["station"]], D["time"] // 1800, D["train"]
    code = lambda y, x, t, z: ((y * 20000 + x) * 2000 + t) * 2 + z
    have, (y, x, t, z) = np.unique(code(*places(b))), places(a); kept = np.zeros(len(y), bool)
    if not len(have): return kept
    for dy in (0, -1, 1):
        for dx in (0, -1, 1):
            for dt in (0, -1, 1):
                u = np.flatnonzero(~kept); c = code(y[u] + dy, x[u] + dx, t[u] + dt, z[u]); r = np.argsort(c); kept[u[r]] = have[np.searchsorted(have, c[r]).clip(0, len(have) - 1)] == c[r]
    return kept


def by_cause(a, kept):
    """(lost trips, lost stop calls, words or None)"""
    gone = np.bincount(a["own"], ~kept, a["trips"]); lost = (gone >= 1) & (gone >= .5 * np.bincount(a["own"], minlength=a["trips"])); best = None
    for words, v in a["traits"].items():
        n, k = int(v.sum()), int((v & lost).sum()); share = gone[v].sum() / max(1, gone.sum())
        if k < CAUSE_TRIPS or n > .5 * a["trips"] or share < CAUSE_SHARE: continue
        times = (k / n) / (((lost & ~v).sum() + 1) / (a["trips"] - n + 1))
        if times >= CAUSE_TIMES and (best is None or times > best[0]): best = times, share, words, k, n
    return int(lost.sum()), int(gone.sum()), best and f"trips with this trait: {best[2]} ({best[3]} of {best[4]} lost, {"over 1000" if best[0] > 1000 else round(best[0])} times as often as others, {100 * best[1]:.0f}% of all lost stop calls)"


def odd_dates(kind, dates):
    """Dates of a file that are no such day: Monday to Friday, Saturday and Sunday are three sorts."""
    sort = lambda day: max(4, day.weekday()); days = [datetime.date(n // 10000, n // 100 % 100, n % 100) for n in dates]
    return [f"{day:%A} {day}" for day in days if sort(day) != {"saturday": 5, "sunday": 6}.get(kind, 4)]


def compare(task):
    country, kind, old, new, paths = task
    with tempfile.TemporaryDirectory() as folder:
        a = load(folder, old, paths, country, kind); b = load(folder, new, {"stations": f"country-data/{country}/built/stations.bin", kind: f"country-data/{country}/built/service-day-{kind}.bin"}, country, kind)
    if a is None or b is None: return country, kind, None
    return country, kind, (len(once(a)), len(once(b)), odd_dates(kind, b["dates"]), a["dates"], b["dates"], *(lambda kept: (by_area(a, b, kept), by_cause(a, kept)))(still_served(a, b)))


def main(old, new, *only):
    if os.path.isdir(old) and old != ".": files = {name: None for name in sorted({f.split(".")[0] for f in os.listdir(old) if f.endswith(".weekday.bin")})}
    else: files = published(old)
    unknown = set(only) - set(files)
    if unknown: sys.exit("not among the published countries: " + ", ".join(sorted(unknown)))
    tasks = [(c, k, old, new, files[c]) for c in files if not only or c in only for k in KINDS]
    with Pool(min(3, os.cpu_count() or 1)) as pool: results = pool.map(compare, sorted(tasks, key=lambda t: t[0] != "germany"), chunksize=1)
    missing, places, causes, change, odd, days = {}, {}, {}, {}, {}, {}
    for country, kind, r in results:
        if r is None: missing.setdefault(country, []).append(kind); continue
        before, now, dates, was, will, area, (trips, calls, cause) = r; days[country, kind] = was, will; change.setdefault(country, []).append((100 * (now / max(1, before) - 1), kind, trips))
        for lost, x, y, empty, place, what in area: places.setdefault((country, place), []).append((lost, x, y, empty, kind, what))
        for day in dates: odd.setdefault((country, day), []).append(kind)
        if cause: causes.setdefault(country, []).append((calls, kind, cause))
    print(f"{len(change)} countries compared, four kinds of day each. Stop calls now against before, the kind of day that changed most:")
    line = [f"{c} {v:+.1f}% ({k})" for c, (v, k, _) in sorted(((c, max(l, key=lambda x: abs(x[0]))) for c, l in change.items()), key=lambda x: x[1][0]) if abs(v) >= .05]
    for i in range(0, len(line), 5): print("  " + "; ".join(line[i:i + 5]))
    if len(change) > len(line): print(f"  {len(change) - len(line)} others: less than 0.05%")
    if missing: print("MISSING in one of the two editions: " + "; ".join(f"{c} ({', '.join(k)})" for c, k in sorted(missing.items())))
    for (country, day), l in sorted(odd.items()): print(f"ANOTHER SORT OF DAY, {country}: {' and '.join(l)} with trips from {day}. Fine only if those lines run the same on both")
    for country, l in sorted(causes.items()):
        calls, kind, words = max(l); print(f"LIKELY ONE CAUSE, {country} ({', '.join(k for _, k, _ in sorted(l, key=lambda x: KINDS.index(x[1])))}). Lost most, {kind}: {words}")
    ranked = sorted(places.items(), key=lambda x: -max(v[0] * v[3] for v in x[1]))             # what is really gone first
    short = lambda dates: "+".join(f"{n // 100 % 100:02d}-{n % 100:02d}" for n in dates)
    if ranked: print(f"PLACES with a clear loss: {len(ranked)}" + (", 14 of them" if len(ranked) > 14 else "") + ". Gone: nothing runs there around that time any more; few gone means fewer trips, or doubles taken out:")
    for (country, place), l in ranked[:14]:
        lost, x, y, empty, kind, what = max(l); print(f"  {country}, {place}: {x} -> {y} stop calls ({100 * empty:.0f}% gone), {kind}, {what}" + (f"; also {', '.join(k for *_, k, _ in l if k != kind)}" if len(l) > 1 else "") + (f"; days {short(days[country, kind][0])} -> {short(days[country, kind][1])}" if days[country, kind][0] != days[country, kind][1] else ""))
    print("Result: " + ("look at the lines above before publishing. They are hints: a line can really have ended, or the old day was special (Christmas market, football). Look at two or three other days of the source." if missing or odd or causes or ranked else "nothing to look at."))
    return 1 if missing or odd or causes or ranked else 0


if __name__ == "__main__":
    if len(sys.argv) < 3: sys.exit(__doc__)
    sys.exit(main(*sys.argv[1:]))
