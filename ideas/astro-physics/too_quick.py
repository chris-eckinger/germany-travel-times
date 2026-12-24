"""Idea 56, the list for a repair: python3 too_quick.py <checkout> COUNTRY... : lines without trains, on all four kinds of day, whose trips cannot be driven. Writes <country>.tsv into OUT.
A trip is looked at if it does more than 60 km/h in straight lines over its whole way (LISTED_KMH). It counts as too quick if the line is also far quicker than others on the same stretches (destripe.py),
or if its rides between stops less than 3 km apart do more than 60 km/h together (75 outside Germany, where country roads allow more), at least 5 of them, even with a minute more: no motorway explains that.
Named are lines where that holds for at least half of the fast trips. Where rides of 5 km or more make up over 30% of the way, the line is kept apart ("long rides"): it may use a fast road. Writes <country>-drivable.json as well (form of countries/germany-drivable.json)."""
import sys, re, os, json, csv, gzip, tempfile, collections, numpy as np
import destripe as S
R = sys.argv[1]; OUT = os.environ.get("OUT", "."); KINDS = ("weekday", "friday", "saturday", "sunday")
# decided by hand after a look at each (24 December 2026). LEAVE: real fast roads (harbour road Maasvlakte, E4, E134); hardly quicker than allowed (952); stops where one cannot get off explain it (L1364); the link with the Netherlands holds trips of them (T11, C7).
LEAVE = {"netherlands": ["EBS | 903"], "sweden": ["Länstrafiken Västerbotten | 617"], "norway": ["Farte | 301"], "great-britain": ["Ferryhill Village Travel | 952"], "spain": ["17 Bages Bus, SAU | L1364"], "germany": ["Verkehrsgemeinschaft Grafschaft Bentheim | T11", "VGM/VRL | C7"]}
# long rides, but on demand: written by the operator (5505), the numbers around them (802, 815, 841), or by name (AST)
ADD = {"germany": [*("Verkehrsgesellschaft Mecklenburg Vorpommern mbH | " + n for n in ("5505", "802", "815", "841")), "NVV ESM AST | 812", "NVV ESM AST | 880"]}
# CLASS of a named line. "impossible": for at least half of its fast trips, even with a minute more, the whole way or the rides under 3 km do more than 80 km/h in straight lines, the highest speed allowed for a bus on a country road.
# "on demand": said by the operator or by the name; everything else is "suspected".
SAID = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "on_demand.json"))) if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), "on_demand.json")) else {}
def word(name): return bool(re.search(r"Ruf|AST|Anruf|ALT\b|Flex|R[ée]sa|Demand|Taxi", name.split(" | ")[1]) or "AST" in name.split(" | ")[0])
def day(c, kind):
    with tempfile.TemporaryDirectory() as d: return S.C.load(d, R, {k: f"country-data/{c}/built/{v}.bin" for k, v in (("stations", "stations"), ("weekday", "service-day-" + kind))}, c, "weekday")
def facts(c, kind): return [r.split("\t") for r in gzip.open(f"{R}/country-data/{c}/built/trip-facts-{kind}.tsv.gz", "rt", encoding="utf-8").read().rstrip("\n").split("\n")[1:]]
def rides(D):
    own, s, t = D["own"], D["station"], D["time"].astype(np.int64); at = np.flatnonzero(own[1:] == own[:-1]); la, lo = D["la"], D["lo"]; a, b = s[at], s[at + 1]
    return at, own[at], np.hypot((la[a] - la[b]) * 111.195, (lo[a] - lo[b]) * 111.195 * np.cos(np.radians(la[a]))), t[at + 1] - t[at]
if __name__ == "__main__":
    for c in sys.argv[2:]:
        rows = {}
        for kind in KINDS:
            D, F = day(c, kind), facts(c, kind); n = D["trips"]; assert len(F) == n
            names, num = np.unique([r[3] + " | " + r[1] for r in F], return_inverse=True); at, tr, km, sec = rides(D); own = D["own"]
            rail = np.zeros(n, bool); rail[own[D["train"]]] = True; L, p, x, _, _ = S.table(D, num); o, k, m, _ = S.solve(L, p, x) if len(L) else (np.ones(1), np.zeros(1), np.zeros(1), 0); o, k, m = (np.r_[v, np.full(len(names) - len(v), f)] for v, f in ((o, 1.), (k, 0), (m, 0.)))
            way, time = np.bincount(tr, km, n), np.bincount(tr, sec, n); near = (km < 3) & (km > .05); sway, stime, scount = np.bincount(tr[near], km[near], n), np.bincount(tr[near], sec[near], n), np.bincount(tr[near], minlength=n); far = np.zeros(n); np.maximum.at(far, tr, km)
            long = np.bincount(tr[km >= 5], km[km >= 5], n) / np.maximum(way, .1); limit = 60 if c == 'germany' else 75; v = way * 3600 / np.maximum(time, 60); sv = sway * 3600 / np.maximum(stime, 60); proof = (scount >= 5) & (sway * 3600 > limit * (stime + 60)) & (way * 3600 > 60 * (time + 60)); hard = (way * 3600 > 80 * (time + 60)) | (scount >= 5) & (sway * 3600 > 80 * (stime + 60)); fast = ~rail & (v > 60) & (way > 3)
            for i in np.flatnonzero(fast):
                r = rows.setdefault(names[num[i]], dict(name=names[num[i]], fast=0, short=0, hard=0, all=collections.Counter(), factor=[], v=[], sv=[], far=[], long=[], km=[], min=[], mode=F[i][5], eg=(D["name"](int(D["station"][at[np.searchsorted(tr, i)]])), kind, i)))
                r["fast"] += 1; r["short"] += proof[i]; r["hard"] += hard[i]; r["long"].append(long[i]); r["v"].append(v[i]); r["sv"].append(sv[i] if scount[i] >= 5 else np.nan); r["far"].append(far[i]); r["km"].append(way[i]); r["min"].append(time[i] / 60)
                if k[num[i]] >= S.PAIRS and m[num[i]] >= S.MINUTES: r["factor"].append(o[num[i]])
            count = np.bincount(num[~rail], minlength=len(names))
            for name, r in rows.items():
                q = np.searchsorted(names, name)
                if q < len(names) and names[q] == name: r["all"][kind] = int(count[q])
        def named(r): return "by hand" if r["name"] in LEAVE.get(c, []) else "yes" if r["name"] in ADD.get(c, []) else "" if not (r["factor"] and np.median(r["factor"]) <= S.LOW or r["short"] >= max(1, r["fast"] / 2)) else "long rides" if np.median(r["long"]) > .3 else "yes"
        def kind_of(r): return "" if named(r) != "yes" else "on demand" if r["name"] in SAID.get(c, {}) or word(r["name"]) else "impossible" if r["hard"] >= r["fast"] / 2 else "suspected"
        with open(f"{OUT}/{c}.tsv", "w", encoding="utf-8") as f:
            f.write("line\tfast trips\tall trips\tfactor\tkm/h\tkm/h on short rides\tlongest ride km\tkm\tminutes\tshort proof trips\tshare of long rides\tnamed\ttype\tnear\tclass\timpossible trips\trule\n"); med = lambda v: "" if not np.isfinite(v).any() else f"{np.nanmedian(v):.2f}"
            for name, r in sorted(rows.items()): f.write("\t".join(map(str, (name, r["fast"], sum(r["all"].values()), med(np.array(r["factor"] or [np.nan])), med(np.array(r["v"])), med(np.array(r["sv"])), med(np.array(r["far"])), med(np.array(r["km"])), med(np.array(r["min"])), r["short"], med(np.array(r["long"])), named(r), r["mode"], r["eg"][0], kind_of(r), r["hard"], "" if named(r) != "yes" else "+".join(w for w, q in (("others", r["factor"] and np.median(r["factor"]) <= S.LOW), ("near", r["short"] >= max(1, r["fast"] / 2))) if q) or "by hand"))) + "\n")
        Y, Z = ([(n, r) for n, r in sorted(rows.items()) if named(r) == w] for w in ("yes", "long rides"))
        for tail, kinds, words in (("drivable", ("impossible", "on demand"), "whose times are too short to be driven, or that run on demand"), ("suspected", ("suspected",), "that are only suspected: above 60 km/h in straight lines, but a real quick bus is not excluded")):
            W = [n for n, r in Y if kind_of(r) in kinds]
            if W: json.dump({"about": f"Lines without trains {words} (ideas/astro-physics.md, section 56), for prep/drivable_lines.py.", "spread": [], "whole": ["/".join(n.split(" | ", 1)[::-1]) for n in W]}, open(f"{OUT}/{c}-{tail}.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"{c}: {len(rows)} lines with a trip above 60 km/h; named {len(Y)} with {sum(r['fast'] for _, r in Y)} fast trips on the four days, {len({n.split(' | ')[0] for n, _ in Y})} operators; kept apart because of long rides {len(Z)}: {', '.join(n for n, _ in Z)[:300]}", flush=True)
