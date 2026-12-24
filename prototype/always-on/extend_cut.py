"""Carries a cut over to newer timetables, so that regions in which nothing changed stay as they are (see KEEP_REGIONS in needed.cpp).
Stations are found again by country and number, or by place when a country has another number of stations. New countries get regions of their own.
Usage: python3 -I extend_cut.py <old dump folder> <old cut, int32 per station> <new dump folder> <output> [rides a day per new region, 1500000]
Both folders as written by prototype/always-on/dump.mjs (base and weekday, with hop_dep.i4)."""
import json, sys
import numpy as np, scipy.sparse as sp, scipy.sparse.csgraph as cg
from scipy.spatial import cKDTree
old, cut, new, output = sys.argv[1:5]; target = float(sys.argv[5]) if len(sys.argv) > 5 else 1.5e6
def places(folder):
    meta = json.load(open(folder + "/meta.json")); offsets = [x["offset"] for x in meta["parts"]] + [meta["stationCount"]]
    a, b = np.radians(np.fromfile(folder + "/lat.f8") / 1e7), np.radians(np.fromfile(folder + "/lon.f8") / 1e7)
    return {x["key"]: slice(offsets[i], offsets[i + 1]) for i, x in enumerate(meta["parts"])}, np.stack([np.cos(a) * np.cos(b), np.cos(a) * np.sin(b), np.sin(a)], 1) * 6371000, meta["stationCount"]
before, at_before, _ = places(old); now, at, n = places(new); part_before = np.fromfile(cut, "<i4"); assert len(part_before) == len(at_before)
arrival, departure = np.fromfile(new + "/weekday/hop_arrival_station.Int32Array", "<i4"), np.fromfile(new + "/weekday/hop_dep.i4", "<i4")
rides = np.bincount(arrival, minlength=n) + np.bincount(departure, minlength=n)
offsets, targets, canonical = (np.fromfile(new + "/" + x, "<i4") for x in ("fp_offsets.i4", "fp_targets.i4", "canonical.i4")); source = np.repeat(np.arange(n), np.diff(offsets))
_, group = cg.connected_components(sp.coo_matrix((np.ones(len(source)), (source, targets)), shape=(n, n)), directed=False)
part = np.full(n, -1, np.int32); regions = part_before.max() + 1; fresh = []
for country, here in now.items():
    if country not in before: fresh.append(country); continue
    there = before[country]
    if there.stop - there.start == here.stop - here.start and np.abs(at_before[there] - at[here]).max() < 1000: part[here] = part_before[there]; continue
    _, nearest = cKDTree(at_before[there]).query(at[here]); part[here] = part_before[there][nearest]; print(country, "matched by place")
for country in fresh:
    here = now[country]; inside = np.arange(here.start, here.stop); count = max(1, round(rides[inside].sum() / 2 / target)); p = np.zeros(len(inside), int)
    if count > 1:
        import pymetis
        number, g = np.unique(group[inside], return_inverse=True); place = np.full(n, -1); place[inside] = g; x = (place[departure] >= 0) & (place[arrival] >= 0) & (group[departure] != group[arrival])
        m = sp.coo_matrix((np.ones(x.sum()), (place[departure[x]], place[arrival[x]])), shape=(len(number),) * 2).tocsr(); m = (m + m.T).tocsr(); w = np.bincount(g, weights=rides[inside] + 1)
        p = np.array(pymetis.part_graph(count, xadj=m.indptr.astype(np.int32), adjncy=m.indices.astype(np.int32), eweights=m.data.astype(np.int32), vweights=w.astype(np.int32), options=pymetis.Options(ufactor=1000, ncuts=8, niter=20))[1])[g]
    part[inside] = regions + p; regions += count; print(country, "is new:", count, "region(s)")
part = part[canonical]
# A walk must not cross a cut: a group of stations joined by walks goes to the region with most of its rides.
torn = np.zeros(group.max() + 1, bool); torn[group[source[part[source] != part[targets]]]] = True; moved = np.flatnonzero(torn[group]); was = part.copy()
if len(moved):
    m = sp.coo_matrix((rides[moved] + 1e-6, (group[moved], part[moved])), shape=(group.max() + 1, regions)).tocsr(); home = np.asarray(m.argmax(axis=1)).ravel(); part[moved] = home[group[moved]]
part = part[canonical]; assert not (part[source] != part[targets]).any(), "a walk crosses a cut"
names, part = np.unique(part, return_inverse=True); part.astype("<i4").tofile(output)
print(len(names), "regions;", int((part[departure] != part[arrival]).sum()), "crossing rides;", int((names[part] != was).sum()), "stations moved because of walks")
