"""A stand-in cut of the stations into regions with METIS, for trying the method before or beside the real cut.
Edges: rides between stations (weight: how many a day) and walks between stations (heavy, so that few walks cross a cut).
Usage: python3 -I cut.py <dump folder> <number of regions> <output file> [walk weight]"""
import sys
import numpy as np, pymetis
folder, count, output = sys.argv[1], int(sys.argv[2]), sys.argv[3]
walk_weight = int(sys.argv[4]) if len(sys.argv) > 4 else 2000
read = lambda name, kind: np.fromfile(f"{folder}/{name}", kind)
first, hops, to = read("weekday/trip_first_station.bin", "i4"), read("weekday/trip_hops.bin", "u2"), read("weekday/hop_arrival_station.bin", "i4")
flags = read("weekday/hop_flags.bin", "u1")
starts = np.concatenate([[0], np.cumsum(hops)[:-1]]).astype(np.int64)
origin = np.empty_like(to); origin[1:] = to[:-1]; origin[starts[hops > 0]] = first[hops > 0]
mismatch, station = read("weekday/mismatch_hop.bin", "i4"), read("weekday/mismatch_station.bin", "i4")
origin[mismatch] = station
open_trip = np.add.reduceat(flags.astype(np.int64), starts) > 0
use = np.repeat(open_trip, hops)
offsets, targets = read("stations/offsets.i4", "i4"), read("stations/targets.i4", "i4")
stations = len(offsets) - 1
walkers = np.repeat(np.arange(stations), np.diff(offsets))
a, b = np.concatenate([origin[use], walkers]).astype(np.int64), np.concatenate([to[use], targets]).astype(np.int64)
weight = np.concatenate([np.ones(use.sum(), np.int64), np.full(len(targets), walk_weight)])
keep = a != b; low, high = np.minimum(a, b)[keep], np.maximum(a, b)[keep]
key, where = np.unique(low * stations + high, return_inverse=True)
weights = np.minimum(np.bincount(where, weight[keep]), 1_000_000).astype(np.int64)
low, high = key // stations, key % stations
node_weight = np.bincount(origin[use], minlength=stations) + 1
source, target, w = np.concatenate([low, high]), np.concatenate([high, low]), np.concatenate([weights, weights])
order = np.argsort(source, kind="stable"); xadj = np.concatenate([[0], np.cumsum(np.bincount(source, minlength=stations))])
_, region = pymetis.part_graph(count, xadj=xadj, adjncy=target[order], eweights=w[order], vweights=node_weight, recursive=False, options=pymetis.Options(ufactor=600, contig=0, niter=30, ncuts=2))
region = np.asarray(region, dtype=np.int32); region.tofile(output)
cut = region[origin[use]] != region[to[use]]; walk_cut = region[walkers] != region[targets]
print(f"rides {use.sum()}, crossing {cut.sum()} ({100*cut.mean():.3f}%), walks between stations across a cut {walk_cut.sum()//2} of {len(targets)//2}")
print("rides per region (thousand):", sorted((np.bincount(region[origin[use]], minlength=count) // 1000).tolist()))
